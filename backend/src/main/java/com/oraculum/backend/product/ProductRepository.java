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
        // Linha pendente na mesma transação, sem rede: a foto é buscada depois, em lotes (Feature 041, FR-001).
        jdbc.update("INSERT INTO product_photo (product_id, family_id, status) VALUES (?, ?, 'PENDING')", id, familyId);
        return new Product(id, familyId, name, category, unit);
    }

    public List<Product> findByFamilyId(UUID familyId) {
        return jdbc.query("SELECT id, family_id, name, category, unit FROM product WHERE family_id = ? ORDER BY id",
                (rs, row) -> new Product(rs.getObject("id", UUID.class), rs.getObject("family_id", UUID.class),
                        rs.getString("name"), rs.getString("category"), rs.getString("unit")), familyId);
    }

    /** Produto com a foto (Feature 041), por LEFT JOIN: produto sem linha em product_photo vem sem foto e sem pendência. */
    public record WithPhoto(Product product, PhotoView photo) {}

    private static final String WITH_PHOTO = "SELECT p.id, p.family_id, p.name, p.category, p.unit, pp.status, pp.photo_url,"
            + " pp.photographer, pp.photographer_url FROM product p LEFT JOIN product_photo pp"
            + " ON pp.family_id = p.family_id AND pp.product_id = p.id WHERE p.family_id = ?";

    private static WithPhoto withPhoto(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new WithPhoto(new Product(rs.getObject("id", UUID.class), rs.getObject("family_id", UUID.class),
                rs.getString("name"), rs.getString("category"), rs.getString("unit")),
                PhotoView.of(rs.getString("status"), rs.getString("photo_url"), rs.getString("photographer"),
                        rs.getString("photographer_url")));
    }

    public List<WithPhoto> findWithPhotosByFamilyId(UUID familyId) {
        return jdbc.query(WITH_PHOTO + " ORDER BY p.id", (rs, row) -> withPhoto(rs), familyId);
    }

    public PhotoView findPhotoView(UUID familyId, UUID id) {
        return jdbc.query(WITH_PHOTO + " AND p.id = ?", (rs, row) -> withPhoto(rs), familyId, id).stream()
                .findFirst().map(WithPhoto::photo).orElse(PhotoView.NONE);
    }

    /** Fotos de vários produtos de uma vez (revisão do cupom); produto sem linha não entra no mapa. */
    public Map<UUID, PhotoView> findPhotoViews(UUID familyId, java.util.Collection<UUID> ids) {
        Map<UUID, PhotoView> result = new LinkedHashMap<>();
        if (ids.isEmpty()) return result;
        String placeholders = String.join(", ", ids.stream().map(ignored -> "?").toList());
        java.util.List<Object> args = new java.util.ArrayList<>();
        args.add(familyId);
        args.addAll(ids);
        jdbc.query(WITH_PHOTO + " AND p.id IN (" + placeholders + ")", rs -> {
            WithPhoto row = withPhoto(rs);
            result.put(row.product().id(), row.photo());
        }, args.toArray());
        return result;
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
