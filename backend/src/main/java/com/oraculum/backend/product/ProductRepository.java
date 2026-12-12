package com.oraculum.backend.product;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ProductRepository {
    private final JdbcTemplate jdbc;

    public ProductRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Product create(UUID familyId, String name, String category, String unit) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                id, familyId, name, category, unit);
        return new Product(id, familyId, name, category, unit);
    }

    public List<Product> findByFamilyId(UUID familyId) {
        return jdbc.query("SELECT id, family_id, name, category, unit FROM product WHERE family_id = ? ORDER BY id",
                (rs, row) -> new Product(rs.getObject("id", UUID.class), rs.getObject("family_id", UUID.class),
                        rs.getString("name"), rs.getString("category"), rs.getString("unit")), familyId);
    }

    /** Trava o produto: conflita com o FOR KEY SHARE que as FKs tomam ao inserir uso novo (Solutions, K3). */
    public Optional<Product> findForUpdate(UUID familyId, UUID id) {
        return jdbc.query("SELECT id, family_id, name, category, unit FROM product WHERE family_id = ? AND id = ? FOR UPDATE",
                (rs, row) -> new Product(rs.getObject("id", UUID.class), rs.getObject("family_id", UUID.class),
                        rs.getString("name"), rs.getString("category"), rs.getString("unit")), familyId, id)
                .stream().findFirst();
    }

    public void update(UUID familyId, UUID id, String name, String category, String unit) {
        jdbc.update("UPDATE product SET name = ?, category = ?, unit = ? WHERE family_id = ? AND id = ?",
                name, category, unit, familyId, id);
    }

    public boolean hasPantryEntries(UUID familyId, UUID id) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM pantry_entry WHERE family_id = ? AND product_id = ?)", Boolean.class, familyId, id));
    }
}
