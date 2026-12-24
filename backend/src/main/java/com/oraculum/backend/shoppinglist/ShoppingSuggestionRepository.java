package com.oraculum.backend.shoppinglist;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.pantry.PantryRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ShoppingSuggestionRepository {
    /** Linha da despensa (uma por data de compra) com a dispensa e a presença na lista do produto. */
    public record Row(PantryRepository.Row pantry, LocalDate dismissedOn, Instant dismissedAt, Instant finishedAt,
                      boolean inList) {}

    private static final String QUERY = "SELECT p.id, p.name, p.category, p.unit, d.purchase_date, a.action,"
            + " a.adjusted_on, r.removed_at, d.purchased_at, s.dismissed_on, s.dismissed_at, c.finished_at,"
            + " (i.id IS NOT NULL) AS in_list"
            + " FROM product p JOIN (SELECT pi.product_id, pu.purchase_date, MAX(pu.created_at) AS purchased_at"
            + " FROM purchase_item pi"
            + " JOIN purchase pu ON pu.family_id = pi.family_id AND pu.id = pi.purchase_id WHERE pi.family_id = ?"
            + " GROUP BY pi.product_id, pu.purchase_date) d"
            + " ON d.product_id = p.id"
            + " LEFT JOIN pantry_removal r ON r.family_id = p.family_id AND r.product_id = p.id"
            + " LEFT JOIN pantry_adjustment a ON a.family_id = p.family_id AND a.product_id = p.id"
            + " LEFT JOIN shopping_suggestion_dismissal s ON s.family_id = p.family_id AND s.product_id = p.id"
            + " LEFT JOIN shopping_list_cycle c ON c.family_id = p.family_id"
            + " LEFT JOIN shopping_list_item i ON i.family_id = p.family_id AND i.product_id = p.id"
            + " WHERE p.family_id = ? ORDER BY p.name, p.id, d.purchase_date";

    private final JdbcTemplate jdbc;

    public ShoppingSuggestionRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Row> findRows(UUID familyId) {
        return jdbc.query(QUERY, (rs, n) -> new Row(PantryRepository.row(rs), rs.getObject("dismissed_on", LocalDate.class),
                instant(rs, "dismissed_at"), instant(rs, "finished_at"), rs.getBoolean("in_list")), familyId, familyId);
    }

    private static Instant instant(java.sql.ResultSet rs, String column) throws java.sql.SQLException {
        java.sql.Timestamp value = rs.getTimestamp(column);
        return value == null ? null : value.toInstant();
    }

    public boolean productBelongsToFamily(UUID familyId, UUID productId) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM product WHERE family_id = ? AND id = ?",
                Integer.class, familyId, productId);
        return count != null && count > 0;
    }

    /** Cria ou substitui a dispensa do produto (uma por produto). */
    public void saveDismissal(UUID familyId, UUID productId, LocalDate dismissedOn) {
        jdbc.update("INSERT INTO shopping_suggestion_dismissal (family_id, product_id, dismissed_on, dismissed_at)"
                + " VALUES (?, ?, ?, now()) ON CONFLICT (family_id, product_id) DO UPDATE SET"
                + " dismissed_on = EXCLUDED.dismissed_on, dismissed_at = EXCLUDED.dismissed_at",
                familyId, productId, dismissedOn);
    }
}
