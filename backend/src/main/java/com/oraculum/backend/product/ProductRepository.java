package com.oraculum.backend.product;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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

    public Product createProvisional(UUID familyId, String name, String category) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit, provisional) VALUES (?, ?, ?, ?, ?, TRUE)",
                id, familyId, name, category, "unidade");
        return new Product(id, familyId, name, category, "unidade", true);
    }

    public List<Product> findByFamilyId(UUID familyId) {
        return jdbc.query("SELECT id, family_id, name, category, unit, provisional FROM product WHERE family_id = ? ORDER BY id",
                (rs, row) -> map(rs), familyId);
    }

    private static Product map(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new Product(rs.getObject("id", UUID.class), rs.getObject("family_id", UUID.class),
                rs.getString("name"), rs.getString("category"), rs.getString("unit"), rs.getBoolean("provisional"));
    }

    /** Marca a única consulta de IA do produto; falso quando não cabe (não provisório, já categorizado ou já tentado). */
    public boolean claimAiTry(UUID familyId, UUID id) {
        return jdbc.update("UPDATE product SET ai_tried = TRUE WHERE family_id = ? AND id = ? AND provisional"
                + " AND category = 'other' AND NOT ai_tried", familyId, id) == 1;
    }

    public void updateCategoryIfProvisional(UUID familyId, UUID id, String category) {
        jdbc.update("UPDATE product SET category = ? WHERE family_id = ? AND id = ? AND provisional AND category = 'other'",
                category, familyId, id);
    }

    public Optional<Product> find(UUID familyId, UUID id) {
        return jdbc.query("SELECT id, family_id, name, category, unit, provisional FROM product WHERE family_id = ? AND id = ?",
                (rs, row) -> map(rs), familyId, id).stream().findFirst();
    }

    /** Grava os campos informados e desliga a marca provisória; não age em produto já editado. */
    public void updateIfProvisional(UUID familyId, UUID id, String unit, String category) {
        jdbc.update("UPDATE product SET unit = COALESCE(?, unit), category = COALESCE(?, category), provisional = FALSE"
                + " WHERE family_id = ? AND id = ? AND provisional", unit, category, familyId, id);
    }

    /** Trava o produto: conflita com o FOR KEY SHARE que as FKs tomam ao inserir uso novo (Solutions, K3). */
    public Optional<Product> findForUpdate(UUID familyId, UUID id) {
        return jdbc.query("SELECT id, family_id, name, category, unit, provisional FROM product WHERE family_id = ? AND id = ? FOR UPDATE",
                (rs, row) -> map(rs), familyId, id)
                .stream().findFirst();
    }

    public void update(UUID familyId, UUID id, String name, String category, String unit) {
        jdbc.update("UPDATE product SET name = ?, category = ?, unit = ?, provisional = FALSE WHERE family_id = ? AND id = ?",
                name, category, unit, familyId, id);
    }

    public boolean exists(UUID familyId, UUID id) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM product WHERE family_id = ? AND id = ?)", Boolean.class, familyId, id));
    }

    /** Onde o produto está em uso; vazio quando não há uso (Grill Q3). Compras contam compras distintas. */
    public Map<String, Object> usage(UUID familyId, UUID id) {
        return jdbc.queryForObject("SELECT"
                        + " (SELECT COUNT(DISTINCT purchase_id) FROM purchase_item WHERE family_id = ? AND product_id = ?) AS purchases,"
                        + " EXISTS (SELECT 1 FROM shopping_list_item WHERE family_id = ? AND product_id = ?) AS shopping_list",
                (rs, row) -> {
                    Map<String, Object> usage = new LinkedHashMap<>();
                    int purchases = rs.getInt("purchases");
                    if (purchases == 0 && !rs.getBoolean("shopping_list")) return usage;
                    usage.put("purchases", purchases);
                    usage.put("shoppingList", rs.getBoolean("shopping_list"));
                    return usage;
                }, familyId, id, familyId, id);
    }

    /** As associações do cupom caem junto pelo ON DELETE CASCADE (Solutions, Exclusão). */
    public boolean delete(UUID familyId, UUID id) {
        return jdbc.update("DELETE FROM product WHERE family_id = ? AND id = ?", familyId, id) == 1;
    }
}
