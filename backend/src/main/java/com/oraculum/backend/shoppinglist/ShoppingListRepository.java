package com.oraculum.backend.shoppinglist;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ShoppingListRepository {
    private static final String SELECT_ITEM = """
            SELECT item.id, item.family_id, item.product_id, product.name, product.category, product.unit,
                   item.status, item.fixed
            FROM shopping_list_item item
            JOIN product ON product.id = item.product_id AND product.family_id = item.family_id
            """;

    private final JdbcTemplate jdbc;

    public ShoppingListRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<ShoppingListItem> findByFamilyId(UUID familyId) {
        return jdbc.query(SELECT_ITEM + " WHERE item.family_id = ? ORDER BY item.id",
                (rs, row) -> mapItem(rs.getObject("id", UUID.class), rs.getObject("family_id", UUID.class),
                        rs.getObject("product_id", UUID.class), rs.getString("name"), rs.getString("category"),
                        rs.getString("unit"), rs.getString("status"), rs.getBoolean("fixed")),
                familyId);
    }

    public boolean productBelongsToFamily(UUID familyId, UUID productId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM product WHERE family_id = ? AND id = ?", Integer.class, familyId, productId);
        return count != null && count > 0;
    }

    public boolean insertIfMissing(UUID id, UUID familyId, UUID productId) {
        return jdbc.update("""
                INSERT INTO shopping_list_item (id, family_id, product_id, status)
                VALUES (?, ?, ?, 'necessary')
                ON CONFLICT (family_id, product_id) DO NOTHING
                """, id, familyId, productId) == 1;
    }

    public Optional<ShoppingListItem> findByFamilyAndProduct(UUID familyId, UUID productId) {
        return jdbc.query(SELECT_ITEM + " WHERE item.family_id = ? AND item.product_id = ?",
                        (rs, row) -> mapItem(rs.getObject("id", UUID.class), rs.getObject("family_id", UUID.class),
                                rs.getObject("product_id", UUID.class), rs.getString("name"), rs.getString("category"),
                                rs.getString("unit"), rs.getString("status"), rs.getBoolean("fixed")),
                        familyId, productId)
                .stream()
                .findFirst();
    }

    public Optional<ShoppingListItem> findByFamilyAndId(UUID familyId, UUID itemId) {
        return jdbc.query(SELECT_ITEM + " WHERE item.family_id = ? AND item.id = ?",
                        (rs, row) -> mapItem(rs.getObject("id", UUID.class), rs.getObject("family_id", UUID.class),
                                rs.getObject("product_id", UUID.class), rs.getString("name"), rs.getString("category"),
                                rs.getString("unit"), rs.getString("status"), rs.getBoolean("fixed")),
                        familyId, itemId)
                .stream()
                .findFirst();
    }

    public boolean updateStatus(UUID familyId, UUID itemId, ShoppingListStatus status) {
        return jdbc.update("UPDATE shopping_list_item SET status = ? WHERE family_id = ? AND id = ?",
                status.value(), familyId, itemId) == 1;
    }

    public boolean updateFixed(UUID familyId, UUID itemId, boolean fixed) {
        return jdbc.update("UPDATE shopping_list_item SET fixed = ? WHERE family_id = ? AND id = ?",
                fixed, familyId, itemId) == 1;
    }

    public void finishCycle(UUID familyId) {
        jdbc.update("DELETE FROM shopping_list_item WHERE family_id = ? AND fixed = FALSE", familyId);
        jdbc.update("""
                UPDATE shopping_list_item SET status = 'necessary'
                WHERE family_id = ? AND fixed = TRUE AND status <> 'necessary'
                """, familyId);
    }

    public boolean delete(UUID familyId, UUID itemId) {
        return jdbc.update("DELETE FROM shopping_list_item WHERE family_id = ? AND id = ?", familyId, itemId) == 1;
    }

    private ShoppingListItem mapItem(UUID id, UUID familyId, UUID productId, String name, String category,
                                     String unit, String status, boolean fixed) {
        return new ShoppingListItem(id, familyId, productId, name, category, unit,
                ShoppingListStatus.fromValue(status).orElseThrow(), fixed);
    }
}
