package com.oraculum.backend.purchase;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PurchaseRepository {
    public record Product(UUID id, String name, String category, String unit) {}
    public record Item(UUID id, UUID familyId, UUID purchaseId, UUID productId, int order, String unit,
                       BigDecimal quantity, BigDecimal unitPrice) {}

    private final JdbcTemplate jdbc;

    public PurchaseRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<String> findStore(UUID family, UUID id) {
        return jdbc.query("SELECT name FROM store WHERE family_id = ? AND id = ?",
                (rs, row) -> rs.getString("name"), family, id).stream().findFirst();
    }

    public Optional<Product> findProduct(UUID family, UUID id) {
        return jdbc.query("SELECT id, name, category, unit FROM product WHERE family_id = ? AND id = ?",
                (rs, row) -> new Product(rs.getObject("id", UUID.class), rs.getString("name"),
                        rs.getString("category"), rs.getString("unit")), family, id).stream().findFirst();
    }

    public void insertPurchase(UUID id, UUID family, LocalDate date, UUID store) {
        insertPurchase(id, family, date, store, null);
    }

    public void insertPurchase(UUID id, UUID family, LocalDate date, UUID store, String accessKey) {
        insertPurchase(id, family, date, store, accessKey, null);
    }

    public void insertPurchase(UUID id, UUID family, LocalDate date, UUID store, String accessKey,
                               BigDecimal receiptTotal) {
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id, access_key, receipt_total)"
                        + " VALUES (?, ?, ?, ?, ?, ?)",
                id, family, date, store, accessKey, receiptTotal);
    }

    /** Há compra da família com a chave e sem total da nota (Feature 089). */
    public boolean receiptTotalMissing(UUID family, String accessKey) {
        Boolean exists = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM purchase WHERE family_id = ? AND access_key = ? AND receipt_total IS NULL)",
                Boolean.class, family, accessKey);
        return Boolean.TRUE.equals(exists);
    }

    /** Compras da chave sem total, mais antiga primeiro; bloqueia as linhas até o fim da transação. */
    public List<UUID> findByAccessKey(UUID family, String accessKey) {
        return jdbc.query("SELECT id FROM purchase WHERE family_id = ? AND access_key = ? AND receipt_total IS NULL"
                        + " ORDER BY purchase_date, id FOR UPDATE",
                (rs, row) -> rs.getObject("id", UUID.class), family, accessKey);
    }

    public void setReceiptTotal(UUID family, UUID id, BigDecimal receiptTotal) {
        jdbc.update("UPDATE purchase SET receipt_total = ? WHERE family_id = ? AND id = ?", receiptTotal, family, id);
    }

    public Optional<String> receiptTotal(UUID family, UUID id) {
        return jdbc.query("SELECT receipt_total FROM purchase WHERE family_id = ? AND id = ?",
                (rs, row) -> Optional.ofNullable(rs.getBigDecimal("receipt_total")), family, id).stream().findFirst()
                .flatMap(value -> value).map(value -> value.setScale(2).toPlainString());
    }

    public Optional<PurchaseDtos.PurchaseResponse> find(UUID family, UUID id) {
        return list(family).stream().filter(p -> p.id().equals(id.toString())).findFirst();
    }

    public boolean existsAccessKey(UUID family, String accessKey) {
        Boolean exists = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM purchase WHERE family_id = ? AND access_key = ?)",
                Boolean.class, family, accessKey);
        return Boolean.TRUE.equals(exists);
    }

    public record StoreRef(UUID id, String name) {}

    /** Mercado da compra importada mais recente da família cujo emitente tem este CNPJ. */
    public Optional<StoreRef> findStoreByCnpj(UUID family, String cnpj) {
        return jdbc.query("SELECT s.id, s.name FROM purchase p JOIN store s ON s.id = p.store_id AND s.family_id = p.family_id"
                        + " WHERE p.family_id = ? AND p.access_key IS NOT NULL AND substring(p.access_key, 7, 14) = ?"
                        + " ORDER BY p.purchase_date DESC, p.created_at DESC LIMIT 1",
                (rs, row) -> new StoreRef(rs.getObject("id", UUID.class), rs.getString("name")),
                family, cnpj).stream().findFirst();
    }

    /** Mercados distintos das compras importadas da família cujo emitente tem esta raiz de CNPJ. */
    public List<StoreRef> findStoresByCnpjRoot(UUID family, String root) {
        return jdbc.query("SELECT DISTINCT s.id, s.name FROM purchase p JOIN store s ON s.id = p.store_id AND s.family_id = p.family_id"
                        + " WHERE p.family_id = ? AND p.access_key IS NOT NULL AND substring(p.access_key, 7, 8) = ?",
                (rs, row) -> new StoreRef(rs.getObject("id", UUID.class), rs.getString("name")), family, root);
    }

    public void insertItem(Item item) {
        jdbc.update("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity, unit_price)"
                        + " VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                item.id(), item.familyId(), item.purchaseId(), item.productId(), item.order(), item.unit(),
                item.quantity(), item.unitPrice());
    }

    public List<PurchaseDtos.PurchaseResponse> list(UUID family) {
        record Header(String id, String date, PurchaseDtos.StoreResponse store, List<PurchaseDtos.ItemResponse> items,
                      String receiptTotal) {}
        Map<UUID, Header> purchases = new LinkedHashMap<>();
        jdbc.query("SELECT p.id AS purchase_id, p.purchase_date, p.receipt_total, s.id AS store_id, s.name AS store_name,"
                        + " pr.id AS product_id, pr.name AS product_name, pr.category, i.unit, i.quantity, i.unit_price"
                        + " FROM purchase p JOIN store s ON s.id = p.store_id AND s.family_id = p.family_id"
                        + " JOIN purchase_item i ON i.purchase_id = p.id AND i.family_id = p.family_id"
                        + " JOIN product pr ON pr.id = i.product_id AND pr.family_id = i.family_id"
                        + " WHERE p.family_id = ? ORDER BY p.purchase_date DESC, p.id, i.item_order",
                rs -> {
                    UUID id = rs.getObject("purchase_id", UUID.class);
                    var purchase = purchases.get(id);
                    if (purchase == null) {
                        purchase = new Header(id.toString(), rs.getObject("purchase_date", LocalDate.class).toString(),
                                new PurchaseDtos.StoreResponse(rs.getString("store_id"), rs.getString("store_name")),
                                new java.util.ArrayList<>(),
                                rs.getBigDecimal("receipt_total") == null ? null
                                        : rs.getBigDecimal("receipt_total").setScale(2).toPlainString());
                        purchases.put(id, purchase);
                    }
                    purchase.items().add(new PurchaseDtos.ItemResponse(
                            new PurchaseDtos.ProductResponse(rs.getString("product_id"), rs.getString("product_name"),
                                    rs.getString("category"), rs.getString("unit")),
                            rs.getBigDecimal("quantity").toPlainString(), rs.getBigDecimal("unit_price").toPlainString()));
                }, family);
        return purchases.values().stream()
                .map(p -> new PurchaseDtos.PurchaseResponse(p.id(), p.date(), p.store(), List.copyOf(p.items()), p.receiptTotal()))
                .toList();
    }

    /** Bloqueia a compra da família até o fim da transação; vazio se não existir. */
    public boolean lockPurchase(UUID family, UUID id) {
        return !jdbc.queryForList("SELECT id FROM purchase WHERE family_id = ? AND id = ? FOR UPDATE", family, id)
                .isEmpty();
    }

    public void deleteItems(UUID family, UUID purchaseId) {
        jdbc.update("DELETE FROM purchase_item WHERE family_id = ? AND purchase_id = ?", family, purchaseId);
    }

    public void updatePurchase(UUID family, UUID id, LocalDate date, UUID store) {
        jdbc.update("UPDATE purchase SET purchase_date = ?, store_id = ? WHERE family_id = ? AND id = ?",
                date, store, family, id);
    }

    public void deletePurchase(UUID family, UUID id) {
        jdbc.update("DELETE FROM purchase WHERE family_id = ? AND id = ?", family, id);
    }
}
