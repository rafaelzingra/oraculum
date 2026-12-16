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
 * resultado. Fonte: Open Food Facts, que limita a busca a 10 chamadas por minuto por IP; as buscas ficam em cache por
 * 24 h (por termo, para todas as famílias), só chamadas à API contam na cota e a foto é guardada no banco.
 * Cada reserva da cota cobre uma chamada. Limpeza, higiene e pet não estão no Open Food Facts: ficam no ícone sem busca.
 */
@Service
public class ProductPhotoService {
    static final int BATCH = 5;
    static final Duration CLAIM = Duration.ofSeconds(60);
    static final Duration RETRY_AFTER_ERROR = Duration.ofMinutes(5);
    static final Duration TOTAL_BUDGET = Duration.ofSeconds(20);
    static final Duration SEARCH_CACHE = Duration.ofHours(24);
    static final Duration QUOTA_WINDOW = Duration.ofMinutes(1);
    /** Categorias da 019 fora do Open Food Facts (só alimentos): nem chegam a ser buscadas. */
    static final java.util.Set<String> NOT_FOOD_CATEGORIES = java.util.Set.of("cleaning", "personal_care", "pet");
    static final String NOT_FOUND = "product.not_found";
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final TypeReference<List<PhotoSearchClient.Photo>> PHOTOS = new TypeReference<>() {};

    public record SyncResult(int processed, int pending) {}

    public record Chosen(String photoUrl, String photographer, String photographerUrl) {}

    /** Dados da foto escolhida (todos obrigatórios). */
    public record Choice(String url, String photographer, String photographerUrl, String sourceUrl) {}

    /** Busca desligada, falha do Open Food Facts ou teto do minuto atingido. */
    public static class Unavailable extends RuntimeException {
        public Unavailable() {
            super("photo.unavailable");
        }
    }

    public static class InvalidPhoto extends RuntimeException {
        public InvalidPhoto() {
            super("photo.invalid");
        }
    }

    private final FamilyRepository families;
    private final ProductPhotoRepository photos;
    private final PhotoSearchClient client;
    private final int perMinuteLimit;
    private final Clock clock;

    @Autowired
    public ProductPhotoService(FamilyRepository families, ProductPhotoRepository photos, PhotoSearchClient client,
                               @Value("${app.photos.per-minute-limit:8}") int perMinuteLimit) {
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
            if (!searchable(item.category())) {
                if (photos.notFound(familyId, item.productId())) processed++;
                continue;
            }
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
        if (!searchable(product.category())) return List.of();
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

    /** Conta a tentativa e confere a cota numa operação só; sem reserva, o Open Food Facts não é chamado. */
    private boolean reserve(UUID productId) {
        Instant now = clock.instant();
        return photos.tryRecordAttempt(productId, now, now.minus(QUOTA_WINDOW), perMinuteLimit);
    }

    /** O Open Food Facts só tem alimentos e bebidas; "other" também é buscado (costuma ser comida não reconhecida). */
    static boolean searchable(String category) {
        return !NOT_FOOD_CATEGORIES.contains(category);
    }

    /** Termo normalizado, até 100 caracteres; o prefixo separa do cache das fontes anteriores. */
    static String cacheKey(String name) {
        String key = "off:" + name.strip().toLowerCase(Locale.ROOT);
        return key.length() > OpenFoodFactsPhotoSearchClient.MAX_QUERY
                ? key.substring(0, OpenFoodFactsPhotoSearchClient.MAX_QUERY) : key;
    }

    /** Busca feita nas últimas 24 h para o mesmo termo, ou nulo. */
    private List<PhotoSearchClient.Photo> cached(ProductPhotoRepository.Claimed product) {
        return photos.cachedSearch(cacheKey(product.name()),
                clock.instant().minus(SEARCH_CACHE)).map(json -> {
            try {
                return valid(JSON.readValue(json, PHOTOS));
            } catch (java.io.IOException exception) {
                return null;
            }
        }).orElse(null);
    }

    /** Chama o Open Food Facts (cota já reservada) e guarda o resultado válido, mesmo vazio, por 24 h. */
    private List<PhotoSearchClient.Photo> searchAndCache(ProductPhotoRepository.Claimed product) {
        List<PhotoSearchClient.Photo> found = valid(client.search(product.name()));
        try {
            photos.cacheSearch(cacheKey(product.name()), JSON.writeValueAsString(found), clock.instant());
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
                .orElseThrow(() -> new FamilyOperationException("family.not_found", true)).id();
    }
}
