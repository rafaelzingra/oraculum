package com.oraculum.backend.pantry;

import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.product.PhotoView;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PantryRepository {
    /** Uma linha por produto e data de compra distinta, com o ajuste (se houver) repetido em cada linha. */
    public record Row(UUID productId, String name, String category, String unit, LocalDate purchaseDate,
                      String action, LocalDate adjustedOn, Instant removedAt, Instant purchasedAt, PhotoView photo) {
        /** Linha sem foto (sugestões da 027 e testes). */
        public Row(UUID productId, String name, String category, String unit, LocalDate purchaseDate, String action,
                   LocalDate adjustedOn, Instant removedAt, Instant purchasedAt) {
            this(productId, name, category, unit, purchaseDate, action, adjustedOn, removedAt, purchasedAt, PhotoView.NONE);
        }
    }

    private static final String BASE = "SELECT p.id, p.name, p.category, p.unit, d.purchase_date, a.action, a.adjusted_on,"
            + " r.removed_at, d.purchased_at,"
            + " pp.status AS photo_status, pp.photo_url, pp.photographer, pp.photographer_url"
            + " FROM product p JOIN (SELECT pi.product_id, pu.purchase_date, MAX(pu.created_at) AS purchased_at"
            + " FROM purchase_item pi"
            + " JOIN purchase pu ON pu.family_id = pi.family_id AND pu.id = pi.purchase_id WHERE pi.family_id = ?"
            + " GROUP BY pi.product_id, pu.purchase_date) d"
            + " ON d.product_id = p.id LEFT JOIN pantry_adjustment a ON a.family_id = p.family_id AND a.product_id = p.id"
            + " LEFT JOIN pantry_removal r ON r.family_id = p.family_id AND r.product_id = p.id"
            + " LEFT JOIN product_photo pp ON pp.family_id = p.family_id AND pp.product_id = p.id"
            + " WHERE p.family_id = ?";
    private static final String ORDER = " ORDER BY p.name, p.id, d.purchase_date";

    private final JdbcTemplate jdbc;

    public PantryRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Row> findRows(UUID familyId) {
        return jdbc.query(BASE + ORDER, (rs, n) -> rowWithPhoto(rs), familyId, familyId);
    }

    public List<Row> findRows(UUID familyId, UUID productId) {
        return jdbc.query(BASE + " AND p.id = ?" + ORDER, (rs, n) -> rowWithPhoto(rs), familyId, familyId, productId);
    }

    /** Cria ou substitui o ajuste do produto (um por produto). */
    public void saveAdjustment(UUID familyId, UUID productId, String action, LocalDate adjustedOn) {
        jdbc.update("INSERT INTO pantry_adjustment (family_id, product_id, action, adjusted_on) VALUES (?, ?, ?, ?)"
                + " ON CONFLICT (family_id, product_id) DO UPDATE SET action = EXCLUDED.action,"
                + " adjusted_on = EXCLUDED.adjusted_on", familyId, productId, action, adjustedOn);
    }

    /** Cria ou substitui a remoção do produto com o instante do banco. */
    public void saveRemoval(UUID familyId, UUID productId) {
        jdbc.update("INSERT INTO pantry_removal (family_id, product_id, removed_at) VALUES (?, ?, CURRENT_TIMESTAMP)"
                + " ON CONFLICT (family_id, product_id) DO UPDATE SET removed_at = EXCLUDED.removed_at",
                familyId, productId);
    }

    public void deleteRemoval(UUID familyId, UUID productId) {
        jdbc.update("DELETE FROM pantry_removal WHERE family_id = ? AND product_id = ?", familyId, productId);
    }

    private static Instant instant(java.sql.ResultSet rs, String column) throws java.sql.SQLException {
        OffsetDateTime value = rs.getObject(column, OffsetDateTime.class);
        return value == null ? null : value.toInstant();
    }

    /** Linha da despensa com a foto do produto (Feature 041). */
    private static Row rowWithPhoto(java.sql.ResultSet rs) throws java.sql.SQLException {
        Row row = row(rs);
        return new Row(row.productId(), row.name(), row.category(), row.unit(), row.purchaseDate(), row.action(),
                row.adjustedOn(), row.removedAt(), row.purchasedAt(), PhotoView.of(rs.getString("photo_status"),
                        rs.getString("photo_url"), rs.getString("photographer"), rs.getString("photographer_url")));
    }

    /** Lê as colunas da despensa da linha atual, sem foto (usado também pelas sugestões). */
    public static Row row(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new Row(rs.getObject("id", UUID.class), rs.getString("name"), rs.getString("category"),
                rs.getString("unit"), rs.getObject("purchase_date", LocalDate.class), rs.getString("action"),
                rs.getObject("adjusted_on", LocalDate.class),
                instant(rs, "removed_at"), instant(rs, "purchased_at"));
    }
}
