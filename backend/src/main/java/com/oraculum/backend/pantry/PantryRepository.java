package com.oraculum.backend.pantry;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PantryRepository {
    public record Product(UUID id, String name, String category, String unit) {}
    public record Entry(UUID id, UUID productId, BigDecimal quantity, OffsetDateTime recordedAt) {}
    public record EntryRow(UUID id, UUID productId, String name, String category, String unit, BigDecimal quantity,
                           OffsetDateTime recordedAt) {}

    private final JdbcTemplate jdbc;

    public PantryRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Product> findProduct(UUID familyId, UUID productId) {
        return jdbc.query("SELECT id, name, category, unit FROM product WHERE family_id = ? AND id = ?",
                (rs, row) -> new Product(rs.getObject("id", UUID.class), rs.getString("name"),
                        rs.getString("category"), rs.getString("unit")), familyId, productId).stream().findFirst();
    }

    public Entry createEntry(UUID id, UUID familyId, UUID productId, BigDecimal quantity) {
        return jdbc.queryForObject("INSERT INTO pantry_entry (id, family_id, product_id, quantity)"
                        + " VALUES (?, ?, ?, ?) RETURNING id, product_id, quantity, created_at",
                (rs, row) -> new Entry(rs.getObject("id", UUID.class), rs.getObject("product_id", UUID.class),
                        rs.getBigDecimal("quantity"), rs.getObject("created_at", OffsetDateTime.class)),
                id, familyId, productId, quantity);
    }

    public List<EntryRow> findEntriesByFamilyId(UUID familyId) {
        return jdbc.query("SELECT e.id, e.product_id, p.name, p.category, p.unit, e.quantity, e.created_at"
                        + " FROM pantry_entry e JOIN product p ON p.id = e.product_id AND p.family_id = e.family_id"
                        + " WHERE e.family_id = ? ORDER BY e.product_id, e.created_at, e.id",
                (rs, row) -> new EntryRow(rs.getObject("id", UUID.class),
                        rs.getObject("product_id", UUID.class), rs.getString("name"), rs.getString("category"),
                        rs.getString("unit"), rs.getBigDecimal("quantity"),
                        rs.getObject("created_at", OffsetDateTime.class)), familyId);
    }
}
