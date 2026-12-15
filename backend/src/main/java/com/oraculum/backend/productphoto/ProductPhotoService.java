package com.oraculum.backend.productphoto;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.product.CatalogException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Fotos de produto (Feature 041). O {@code sync} reserva, busca fora de transação, baixa a miniatura e grava o
 * resultado. Termos do Pixabay: buscas ficam em cache por 24 h (por termo, para todas as famílias), só chamadas à API
 * contam na cota por minuto (que vale para a chave inteira) e a miniatura é guardada, sem hotlink permanente.
 * Cada reserva da cota cobre uma busca de produto, que pode fazer até 2 chamadas ao Pixabay (estrita e ampla).
 */
@Service
public class ProductPhotoService {
    static final int BATCH = 5;
    static final Duration CLAIM = Duration.ofSeconds(60);
    static final Duration RETRY_AFTER_ERROR = Duration.ofMinutes(5);
    static final Duration TOTAL_BUDGET = Duration.ofSeconds(20);
    static final Duration SEARCH_CACHE = Duration.ofHours(24);
    static final Duration QUOTA_WINDOW = Duration.ofMinutes(1);
    static final java.util.Set<String> FOOD_CATEGORIES = java.util.Set.of("produce", "meat_seafood",
            "dairy_eggs_deli", "bakery", "pantry_staples", "beverages", "frozen", "snacks_sweets");
    static final String NOT_FOUND = "Produto não encontrado.";
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final TypeReference<List<PhotoSearchClient.Photo>> PHOTOS = new TypeReference<>() {};

    public record SyncResult(int processed, int pending) {}

    public record Chosen(String photoUrl, String photographer, String photographerUrl) {}

    /** Dados da foto escolhida (todos obrigatórios). */
    public record Choice(String url, String photographer, String photographerUrl, String sourceUrl) {}

    /** Sem chave, falha do Pixabay ou teto do minuto atingido. */
    public static class Unavailable extends RuntimeException {
        public Unavailable() {
            super("Fotos indisponíveis.");
        }
    }

    public static class InvalidPhoto extends RuntimeException {
        public InvalidPhoto() {
            super("Foto inválida.");
        }
    }

    private final FamilyRepository families;
    private final ProductPhotoRepository photos;
    private final PhotoSearchClient client;
    private final int perMinuteLimit;
    private final Clock clock;

    @Autowired
    public ProductPhotoService(FamilyRepository families, ProductPhotoRepository photos, PhotoSearchClient client,
                               @Value("${app.photos.per-minute-limit:45}") int perMinuteLimit) {
        this(families, photos, client, perMinuteLimit, Clock.systemUTC());
    }

    ProductPhotoService(FamilyRepository families, ProductPhotoRepository photos, PhotoSearchClient client,
                        int perMinuteLimit, Clock clock) {
        this.families = families;
        this.photos = photos;
        this.client = client;
        this.perMinuteLimit = perMinuteLimit;
        this.clock = clock;
    }

    public SyncResult sync(UUID userId) {
        UUID familyId = requireFamily(userId);
        Instant now = clock.instant();
        List<ProductPhotoRepository.Claimed> claimed = photos.claim(familyId, now, now.plus(CLAIM), BATCH);
        long deadline = System.nanoTime() + TOTAL_BUDGET.toNanos();
        int processed = 0;
        for (int i = 0; i < claimed.size(); i++) {
            ProductPhotoRepository.Claimed item = claimed.get(i);
            List<PhotoSearchClient.Photo> found = System.nanoTime() > deadline ? null : cached(item);
            if (found == null && (System.nanoTime() > deadline || !reserve(item.productId()))) {
                photos.release(familyId, claimed.subList(i, claimed.size()).stream()
                        .map(ProductPhotoRepository.Claimed::productId).toList());
                break;
            }
            boolean resolved;
            try {
                if (found == null) found = searchAndCache(item);
                resolved = found.isEmpty() ? photos.notFound(familyId, item.productId())
                        : photos.found(familyId, item.productId(), found.get(0), client.download(found.get(0).url()));
            } catch (RuntimeException exception) {
                photos.defer(familyId, item.productId(), clock.instant().plus(RETRY_AFTER_ERROR));
                continue;
            }
            if (resolved) processed++;
        }
        return new SyncResult(processed, photos.pendingCount(familyId));
    }

    public List<PhotoSearchClient.Photo> options(UUID userId, UUID productId) {
        UUID familyId = requireFamily(userId);
        ProductPhotoRepository.Claimed product = photos.product(familyId, productId)
                .orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
        List<PhotoSearchClient.Photo> cached = cached(product);
        if (cached != null) return cached;
        if (!reserve(productId)) throw new Unavailable();
        try {
            return searchAndCache(product);
        } catch (RuntimeException exception) {
            throw new Unavailable();
        }
    }

    public Chosen choose(UUID userId, UUID productId, Choice choice) {
        UUID familyId = requireFamily(userId);
        photos.product(familyId, productId).orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
        if (!PhotoUrls.image(choice.url()) || !PhotoUrls.site(choice.photographerUrl())
                || !PhotoUrls.site(choice.sourceUrl()) || choice.photographer() == null
                || choice.photographer().isBlank() || choice.photographer().length() > 200) {
            throw new InvalidPhoto();
        }
        PhotoSearchClient.Image image;
        try {
            image = client.download(choice.url());
        } catch (RuntimeException exception) {
            throw new Unavailable();
        }
        String url = photos.choose(familyId, productId, choice.photographer(), choice.photographerUrl(),
                choice.sourceUrl(), image);
        return new Chosen(url, choice.photographer(), choice.photographerUrl());
    }

    public java.util.Optional<ProductPhotoRepository.StoredImage> image(UUID userId, UUID productId) {
        return photos.image(requireFamily(userId), productId);
    }

    public void remove(UUID userId, UUID productId) {
        UUID familyId = requireFamily(userId);
        photos.product(familyId, productId).orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
        photos.remove(familyId, productId);
    }

    /** Conta a tentativa e confere a cota numa operação só; sem reserva, o Pixabay não é chamado. */
    private boolean reserve(UUID productId) {
        Instant now = clock.instant();
        return photos.tryRecordAttempt(productId, now, now.minus(QUOTA_WINDOW), perMinuteLimit);
    }

    /** Categorias da 019 que são comida ou bebida: a busca usa a categoria "food" do Pixabay. */
    static boolean food(String category) {
        return FOOD_CATEGORIES.contains(category);
    }

    /** Termo normalizado e o tipo de busca (com ou sem filtro de comida), até 100 caracteres. */
    static String cacheKey(String name, boolean food) {
        String key = (food ? "food:" : "any:") + name.strip().toLowerCase(Locale.ROOT);
        return key.length() > PixabayPhotoSearchClient.MAX_QUERY ? key.substring(0, PixabayPhotoSearchClient.MAX_QUERY) : key;
    }

    /** Busca feita nas últimas 24 h para o mesmo termo, ou nulo. */
    private List<PhotoSearchClient.Photo> cached(ProductPhotoRepository.Claimed product) {
        return photos.cachedSearch(cacheKey(product.name(), food(product.category())),
                clock.instant().minus(SEARCH_CACHE)).map(json -> {
            try {
                return valid(JSON.readValue(json, PHOTOS));
            } catch (java.io.IOException exception) {
                return null;
            }
        }).orElse(null);
    }

    /** Chama o Pixabay (cota já reservada) e guarda o resultado válido, mesmo vazio, por 24 h. */
    private List<PhotoSearchClient.Photo> searchAndCache(ProductPhotoRepository.Claimed product) {
        boolean food = food(product.category());
        List<PhotoSearchClient.Photo> found = valid(client.search(product.name(), food));
        try {
            photos.cacheSearch(cacheKey(product.name(), food), JSON.writeValueAsString(found), clock.instant());
        } catch (java.io.IOException exception) {
            // Sem cache a busca ainda vale; a próxima tentativa chama a API de novo.
        }
        return found;
    }

    /** Descarta resultados com URL fora do formato aceito pelo {@code PUT}; a primeira válida vence (Grill Q4). */
    private static List<PhotoSearchClient.Photo> valid(List<PhotoSearchClient.Photo> found) {
        List<PhotoSearchClient.Photo> result = new ArrayList<>();
        for (PhotoSearchClient.Photo photo : found) {
            if (PhotoUrls.image(photo.url()) && PhotoUrls.site(photo.photographerUrl())
                    && PhotoUrls.site(photo.sourceUrl())) {
                result.add(photo);
            }
        }
        return result;
    }

    private UUID requireFamily(UUID userId) {
        return families.findByUserId(userId)
                .orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true)).id();
    }
}
