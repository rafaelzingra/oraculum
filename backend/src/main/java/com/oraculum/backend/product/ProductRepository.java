package com.oraculum.backend.product;

import java.util.List;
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
}
