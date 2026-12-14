package com.oraculum.backend.productphoto;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.product.CatalogException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Fotos de produto (Feature 041). O {@code sync} reserva, busca fora de transação e grava o resultado; só chamadas
 * ao Pexels contam na cota por hora, que vale para a chave inteira (todas as famílias).
 */
@Service
public class ProductPhotoService {
    static final int BATCH = 5;
    static final Duration CLAIM = Duration.ofSeconds(60);
    static final Duration RETRY_AFTER_ERROR = Duration.ofMinutes(5);
    static final Duration TOTAL_BUDGET = Duration.ofSeconds(20);
    static final String NOT_FOUND = "Produto não encontrado.";

    public record SyncResult(int processed, int pending) {}

    public record Chosen(String photoUrl, String photographer, String photographerUrl) {}

    /** Dados da foto escolhida (todos obrigatórios). */
    public record Choice(String url, String photographer, String photographerUrl, String pexelsUrl) {}

    /** Sem chave, falha do Pexels ou teto da hora atingido. */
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
    private final int hourlyLimit;
    private final Clock clock;

    @Autowired
    public ProductPhotoService(FamilyRepository families, ProductPhotoRepository photos, PhotoSearchClient client,
                               @Value("${app.photos.hourly-limit:150}") int hourlyLimit) {
        this(families, photos, client, hourlyLimit, Clock.systemUTC());
    }

    ProductPhotoService(FamilyRepository families, ProductPhotoRepository photos, PhotoSearchClient client,
                        int hourlyLimit, Clock clock) {
        this.families = families;
        this.photos = photos;
        this.client = client;
        this.hourlyLimit = hourlyLimit;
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
            if (System.nanoTime() > deadline || !reserve(item.productId())) {
                photos.release(familyId, claimed.subList(i, claimed.size()).stream()
                        .map(ProductPhotoRepository.Claimed::productId).toList());
                break;
            }
            List<PhotoSearchClient.Photo> found;
            try {
                found = valid(client.search(item.name()));
            } catch (RuntimeException exception) {
                photos.defer(familyId, item.productId(), clock.instant().plus(RETRY_AFTER_ERROR));
                continue;
            }
            boolean resolved = found.isEmpty() ? photos.notFound(familyId, item.productId())
                    : photos.found(familyId, item.productId(), found.get(0));
            if (resolved) processed++;
        }
        return new SyncResult(processed, photos.pendingCount(familyId));
    }

    public List<PhotoSearchClient.Photo> options(UUID userId, UUID productId) {
        UUID familyId = requireFamily(userId);
        String name = photos.productName(familyId, productId).orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
        if (!reserve(productId)) throw new Unavailable();
        try {
            return valid(client.search(name));
        } catch (RuntimeException exception) {
            throw new Unavailable();
        }
    }

    public Chosen choose(UUID userId, UUID productId, Choice choice) {
        UUID familyId = requireFamily(userId);
        photos.productName(familyId, productId).orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
        if (!PhotoUrls.image(choice.url()) || !PhotoUrls.site(choice.photographerUrl())
                || !PhotoUrls.site(choice.pexelsUrl()) || choice.photographer() == null
                || choice.photographer().isBlank() || choice.photographer().length() > 200) {
            throw new InvalidPhoto();
        }
        photos.choose(familyId, productId, choice.url(), choice.photographer(), choice.photographerUrl(),
                choice.pexelsUrl());
        return new Chosen(choice.url(), choice.photographer(), choice.photographerUrl());
    }

    public void remove(UUID userId, UUID productId) {
        UUID familyId = requireFamily(userId);
        photos.productName(familyId, productId).orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
        photos.remove(familyId, productId);
    }

    /** Conta a tentativa e confere a cota numa operação só; sem reserva, o Pexels não é chamado. */
    private boolean reserve(UUID productId) {
        Instant now = clock.instant();
        return photos.tryRecordAttempt(productId, now, now.minus(Duration.ofHours(1)), hourlyLimit);
    }

    /** Descarta resultados com URL fora do formato aceito pelo {@code PUT}; a primeira válida vence (Grill Q4). */
    private static List<PhotoSearchClient.Photo> valid(List<PhotoSearchClient.Photo> found) {
        List<PhotoSearchClient.Photo> result = new ArrayList<>();
        for (PhotoSearchClient.Photo photo : found) {
            if (PhotoUrls.image(photo.url()) && PhotoUrls.site(photo.photographerUrl())
                    && PhotoUrls.site(photo.pexelsUrl())) {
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
