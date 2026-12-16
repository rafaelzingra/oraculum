package com.oraculum.backend.productphoto;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Repository
public class ProductPhotoRepository {
    public record Claimed(UUID productId, String name, String category) {}

    /** Foto guardada no banco (a tela não depende do Open Food Facts). */
    public record StoredImage(byte[] bytes, String contentType) {}

    private static final long QUOTA_LOCK = 41_041L;

    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaction;

    public ProductPhotoRepository(JdbcTemplate jdbc, PlatformTransactionManager transactionManager) {
        this.jdbc = jdbc;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    private static OffsetDateTime at(Instant instant) {
        return OffsetDateTime.ofInstant(instant, ZoneOffset.UTC);
    }

    /**
     * Reserva até {@code limit} linhas pendentes da família num único comando; {@code SKIP LOCKED} impede que um
     * segundo lote pegue as mesmas linhas e a reserva sobrevive à chamada de rede.
     */
    public List<Claimed> claim(UUID familyId, Instant now, Instant until, int limit) {
        return jdbc.query("""
                WITH picked AS (
                    SELECT pp.product_id FROM product_photo pp
                    WHERE pp.family_id = ? AND pp.status = 'PENDING' AND (pp.claimed_until IS NULL OR pp.claimed_until < ?)
                    ORDER BY pp.created_at, pp.product_id LIMIT ? FOR UPDATE OF pp SKIP LOCKED)
                UPDATE product_photo pp SET claimed_until = ?
                FROM picked, product p
                WHERE pp.product_id = picked.product_id AND p.family_id = pp.family_id AND p.id = pp.product_id
                RETURNING pp.product_id, p.name, p.category
                """, (rs, n) -> new Claimed(rs.getObject("product_id", UUID.class), rs.getString("name"),
                        rs.getString("category")),
                familyId, at(now), limit, at(until));
    }

    public void release(UUID familyId, Collection<UUID> productIds) {
        for (UUID productId : productIds) {
            jdbc.update("UPDATE product_photo SET claimed_until = NULL WHERE family_id = ? AND product_id = ?"
                    + " AND status = 'PENDING'", familyId, productId);
        }
    }

    /**
     * Reserva atômica de uma chamada ao Open Food Facts: sob um lock consultivo da transação, conta a janela e só grava
     * a tentativa se ainda há cota. Devolve se reservou; só então a API pode ser chamada (o limite é por IP).
     */
    public boolean tryRecordAttempt(UUID productId, Instant now, Instant since, int limit) {
        return Boolean.TRUE.equals(transaction.execute(status -> {
            jdbc.query("SELECT pg_advisory_xact_lock(?)", rs -> {}, QUOTA_LOCK);
            Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM photo_search_attempt WHERE attempted_at > ?",
                    Integer.class, at(since));
            if (count != null && count >= limit) return false;
            recordAttempt(productId, now);
            return true;
        }));
    }

    public void recordAttempt(UUID productId, Instant now) {
        jdbc.update("INSERT INTO photo_search_attempt (id, product_id, attempted_at) VALUES (?, ?, ?)",
                UUID.randomUUID(), productId, at(now));
    }

    /** Rota do backend que serve a miniatura; o {@code v} muda a cada foto nova para o navegador não usar a antiga. */
    static String localUrl(UUID productId) {
        return "/families/me/products/" + productId + "/photo/image?v=" + UUID.randomUUID().toString().substring(0, 8);
    }

    /** Só resolve linha ainda pendente: uma escolha ou remoção do usuário no meio do lote não é sobrescrita. */
    public boolean found(UUID familyId, UUID productId, PhotoSearchClient.Photo photo, PhotoSearchClient.Image image) {
        return jdbc.update("UPDATE product_photo SET status = 'FOUND', photo_url = ?, photographer = ?,"
                        + " photographer_url = ?, source_url = ?, image = ?, image_type = ?, claimed_until = NULL"
                        + " WHERE family_id = ? AND product_id = ? AND status = 'PENDING'",
                localUrl(productId), photo.photographer(), photo.photographerUrl(), photo.sourceUrl(), image.bytes(),
                image.contentType(), familyId, productId) == 1;
    }

    public boolean notFound(UUID familyId, UUID productId) {
        return jdbc.update("UPDATE product_photo SET status = 'NOT_FOUND', claimed_until = NULL"
                + " WHERE family_id = ? AND product_id = ? AND status = 'PENDING'", familyId, productId) == 1;
    }

    /** Erro do Open Food Facts: continua pendente, com espera antes de nova tentativa. */
    public void defer(UUID familyId, UUID productId, Instant until) {
        jdbc.update("UPDATE product_photo SET claimed_until = ? WHERE family_id = ? AND product_id = ?"
                + " AND status = 'PENDING'", at(until), familyId, productId);
    }

    public int pendingCount(UUID familyId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM product_photo WHERE family_id = ? AND status = 'PENDING'", Integer.class, familyId);
        return count == null ? 0 : count;
    }

    /** Nome e categoria do produto da família (a categoria decide o filtro de comida na busca). */
    public Optional<Claimed> product(UUID familyId, UUID productId) {
        return jdbc.query("SELECT id, name, category FROM product WHERE family_id = ? AND id = ?",
                (rs, n) -> new Claimed(rs.getObject("id", UUID.class), rs.getString("name"), rs.getString("category")),
                familyId, productId).stream().findFirst();
    }

    /** Devolve a URL local da miniatura gravada. */
    public String choose(UUID familyId, UUID productId, String photographer, String photographerUrl, String sourceUrl,
                         PhotoSearchClient.Image image) {
        String url = localUrl(productId);
        jdbc.update("INSERT INTO product_photo (product_id, family_id, status, photo_url, photographer,"
                + " photographer_url, source_url, image, image_type, chosen_by_user)"
                + " VALUES (?, ?, 'FOUND', ?, ?, ?, ?, ?, ?, TRUE)"
                + " ON CONFLICT (product_id) DO UPDATE SET status = 'FOUND', photo_url = EXCLUDED.photo_url,"
                + " photographer = EXCLUDED.photographer, photographer_url = EXCLUDED.photographer_url,"
                + " source_url = EXCLUDED.source_url, image = EXCLUDED.image, image_type = EXCLUDED.image_type,"
                + " chosen_by_user = TRUE, claimed_until = NULL",
                productId, familyId, url, photographer, photographerUrl, sourceUrl, image.bytes(), image.contentType());
        return url;
    }

    public Optional<StoredImage> image(UUID familyId, UUID productId) {
        return jdbc.query("SELECT image, image_type FROM product_photo WHERE family_id = ? AND product_id = ?"
                        + " AND status = 'FOUND' AND image IS NOT NULL",
                (rs, n) -> new StoredImage(rs.getBytes("image"), rs.getString("image_type")), familyId, productId)
                .stream().findFirst();
    }

    /** Resultado guardado da busca pelo termo, se feito depois de {@code since} (cache de 24 h, poupa a cota). */
    public Optional<String> cachedSearch(String query, Instant since) {
        return jdbc.query("SELECT photos FROM photo_search_cache WHERE query = ? AND fetched_at > ?",
                (rs, n) -> rs.getString("photos"), query, at(since)).stream().findFirst();
    }

    public void cacheSearch(String query, String photosJson, Instant now) {
        jdbc.update("INSERT INTO photo_search_cache (query, photos, fetched_at) VALUES (?, ?, ?)"
                + " ON CONFLICT (query) DO UPDATE SET photos = EXCLUDED.photos, fetched_at = EXCLUDED.fetched_at",
                query, photosJson, at(now));
    }

    public void remove(UUID familyId, UUID productId) {
        jdbc.update("INSERT INTO product_photo (product_id, family_id, status) VALUES (?, ?, 'REMOVED')"
                + " ON CONFLICT (product_id) DO UPDATE SET status = 'REMOVED', photo_url = NULL, photographer = NULL,"
                + " photographer_url = NULL, source_url = NULL, image = NULL, image_type = NULL, chosen_by_user = FALSE, claimed_until = NULL",
                productId, familyId);
    }
}
