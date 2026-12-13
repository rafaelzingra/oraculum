package com.oraculum.backend.pantry;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PantryRepository {
    /** Uma linha por produto e data de compra distinta, com o ajuste (se houver) repetido em cada linha. */
    public record Row(UUID productId, String name, String category, String unit, LocalDate purchaseDate,
                      String action, LocalDate adjustedOn) {}

    private static final String BASE = "SELECT p.id, p.name, p.category, p.unit, d.purchase_date, a.action, a.adjusted_on"
            + " FROM product p JOIN (SELECT DISTINCT pi.product_id, pu.purchase_date FROM purchase_item pi"
            + " JOIN purchase pu ON pu.family_id = pi.family_id AND pu.id = pi.purchase_id WHERE pi.family_id = ?) d"
            + " ON d.product_id = p.id LEFT JOIN pantry_adjustment a ON a.family_id = p.family_id AND a.product_id = p.id"
            + " WHERE p.family_id = ?";
    private static final String ORDER = " ORDER BY p.name, p.id, d.purchase_date";

    private final JdbcTemplate jdbc;

    public PantryRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Row> findRows(UUID familyId) {
        return jdbc.query(BASE + ORDER, (rs, n) -> row(rs), familyId, familyId);
    }

    public List<Row> findRows(UUID familyId, UUID productId) {
        return jdbc.query(BASE + " AND p.id = ?" + ORDER, (rs, n) -> row(rs), familyId, familyId, productId);
    }

    /** Cria ou substitui o ajuste do produto (um por produto). */
    public void saveAdjustment(UUID familyId, UUID productId, String action, LocalDate adjustedOn) {
        jdbc.update("INSERT INTO pantry_adjustment (family_id, product_id, action, adjusted_on) VALUES (?, ?, ?, ?)"
                + " ON CONFLICT (family_id, product_id) DO UPDATE SET action = EXCLUDED.action,"
                + " adjusted_on = EXCLUDED.adjusted_on", familyId, productId, action, adjustedOn);
    }

    private static Row row(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new Row(rs.getObject("id", UUID.class), rs.getString("name"), rs.getString("category"),
                rs.getString("unit"), rs.getObject("purchase_date", LocalDate.class), rs.getString("action"),
                rs.getObject("adjusted_on", LocalDate.class));
    }
}
