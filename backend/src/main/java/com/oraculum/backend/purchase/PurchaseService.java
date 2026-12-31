package com.oraculum.backend.purchase;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.product.CatalogException;
import com.oraculum.backend.product.Product;
import com.oraculum.backend.product.ProductService;
import com.oraculum.backend.receipt.AccessKey;
import com.oraculum.backend.receipt.Gtin;
import com.oraculum.backend.receipt.NameKey;
import com.oraculum.backend.receipt.ReceiptDescription;
import com.oraculum.backend.receipt.ReceiptMappingRepository;
import com.oraculum.backend.shoppinglist.ShoppingListRepository;
import com.oraculum.backend.store.Store;
import com.oraculum.backend.store.StoreService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PurchaseService {
    /** Item da compra: produto existente ({@code productId}) ou novo ({@code newProductKey}), nunca os dois. */
    public record ItemRequest(UUID productId, String newProductKey, String quantity, String unitPrice,
                              String receiptDescription, String receiptGtin) {
        public ItemRequest(UUID productId, String quantity, String unitPrice) {
            this(productId, null, quantity, unitPrice, null, null);
        }
    }

    /** Produto criado na confirmação de uma compra importada (Feature 017). */
    public record NewProduct(String key, String name, String category, String unit) {}

    /** Os campos além de data, estabelecimento e itens são opcionais e usados pela importação de cupom. */
    public record CreateRequest(String date, UUID storeId, String newStoreName, List<NewProduct> newProducts,
                                List<ItemRequest> items, String accessKey, String receiptTotal) {
        public CreateRequest(String date, UUID storeId, List<ItemRequest> items) {
            this(date, storeId, null, List.of(), items, null, null);
        }

        public CreateRequest(String date, UUID storeId, String newStoreName, List<NewProduct> newProducts,
                             List<ItemRequest> items, String accessKey) {
            this(date, storeId, newStoreName, newProducts, items, accessKey, null);
        }
    }

    static final String NOT_FOUND = "purchase.not_found";
    private static final Pattern DATE = Pattern.compile("[0-9]{4}-[0-9]{2}-[0-9]{2}");
    private static final int MAX_NEW_PRODUCT_KEY = 64;
    private final FamilyRepository families;
    private final PurchaseRepository purchases;
    private final ProductService products;
    private final StoreService stores;
    private final ReceiptMappingRepository mappings;
    private final ShoppingListRepository shoppingList;

    public PurchaseService(FamilyRepository families, PurchaseRepository purchases, ProductService products,
                           StoreService stores, ReceiptMappingRepository mappings,
                           ShoppingListRepository shoppingList) {
        this.families = families;
        this.purchases = purchases;
        this.products = products;
        this.stores = stores;
        this.mappings = mappings;
        this.shoppingList = shoppingList;
    }

    static LocalDate date(String value) {
        if (value == null || !DATE.matcher(value).matches()) throw invalid();
        try {
            LocalDate date = LocalDate.parse(value);
            if (date.getYear() < 1) throw invalid();
            return date;
        } catch (DateTimeParseException exception) {
            throw invalid();
        }
    }

    static BigDecimal quantity(String value) {
        return decimal(value, 3, true);
    }

    static BigDecimal unitPrice(String value) {
        return decimal(value, 2, false);
    }

    static BigDecimal receiptTotal(String value) {
        if (value == null || !value.matches("[0-9]{1,8}(\\.[0-9]{1,2})?")) throw invalid();
        return new BigDecimal(value).setScale(2);
    }

    private static BigDecimal decimal(String value, int scale, boolean positive) {
        if (value == null || !value.matches("[0-9]+(\\.[0-9]{1," + scale + "})?")) throw invalid();
        BigDecimal number = new BigDecimal(value);
        if (number.compareTo(new BigDecimal("999999." + "9".repeat(scale))) > 0
                || number.signum() < (positive ? 1 : 0)) throw invalid();
        return number.setScale(scale);
    }

    private static FamilyOperationException invalid() {
        return new FamilyOperationException("purchase.invalid", false);
    }

    /**
     * Registra a compra, os cadastros novos e as associações de descrição numa única transação: qualquer rejeição
     * desfaz tudo. Toda a validação de referências acontece antes da primeira gravação.
     */
    @Transactional
    public PurchaseDtos.PurchaseResponse create(UUID user, CreateRequest request) {
        UUID family = family(user);
        LocalDate date = date(request.date());
        boolean newStore = request.newStoreName() != null;
        if ((request.storeId() == null) == !newStore || request.items() == null || request.items().isEmpty()) {
            throw invalid();
        }
        if (request.accessKey() != null && !AccessKey.isValidSaoPauloNfce(request.accessKey())) throw invalid();
        if (request.receiptTotal() != null && request.accessKey() == null) throw invalid();
        BigDecimal receiptTotal = request.receiptTotal() == null ? null : receiptTotal(request.receiptTotal());
        String storeName = newStore ? null : purchases.findStore(family, request.storeId())
                .orElseThrow(() -> new FamilyOperationException("purchase.references_unavailable", false));
        Map<String, NewProduct> newProducts = newProducts(request.newProducts());
        refuseRepeatedNames(user, newProducts.values());
        Set<String> usedKeys = new HashSet<>();
        List<PurchaseRepository.Product> existing = new ArrayList<>();
        List<BigDecimal[]> values = new ArrayList<>();
        List<String> descriptions = new ArrayList<>();
        List<String> gtins = new ArrayList<>();
        for (ItemRequest requestItem : request.items()) {
            if ((requestItem.productId() == null) == (requestItem.newProductKey() == null)) throw invalid();
            values.add(new BigDecimal[] {quantity(requestItem.quantity()), unitPrice(requestItem.unitPrice())});
            descriptions.add(description(requestItem.receiptDescription()));
            gtins.add(gtin(requestItem.receiptGtin()));
            if (requestItem.newProductKey() != null) {
                if (!newProducts.containsKey(requestItem.newProductKey())) throw invalid();
                usedKeys.add(requestItem.newProductKey());
                existing.add(null);
            } else {
                existing.add(purchases.findProduct(family, requestItem.productId())
                        .orElseThrow(() -> new FamilyOperationException("purchase.references_unavailable", false)));
            }
        }
        if (!usedKeys.equals(newProducts.keySet())) throw invalid();

        UUID storeId = request.storeId();
        if (newStore) {
            Store created = stores.create(user, request.newStoreName());
            storeId = created.id();
            storeName = created.name();
        }
        Map<String, PurchaseRepository.Product> createdProducts = new HashMap<>();
        for (NewProduct product : newProducts.values()) {
            Product created = products.create(user, product.name(), product.category(), product.unit());
            createdProducts.put(product.key(), new PurchaseRepository.Product(created.id(), created.name(),
                    created.category(), created.unit()));
        }

        UUID id = UUID.randomUUID();
        List<PurchaseRepository.Item> items = new ArrayList<>();
        List<PurchaseDtos.ItemResponse> response = new ArrayList<>();
        Map<String, UUID> productByDescription = new LinkedHashMap<>();
        Map<String, UUID> productByGtin = new LinkedHashMap<>();
        for (int i = 0; i < request.items().size(); i++) {
            var product = existing.get(i) != null ? existing.get(i)
                    : createdProducts.get(request.items().get(i).newProductKey());
            BigDecimal quantity = values.get(i)[0];
            BigDecimal price = values.get(i)[1];
            items.add(new PurchaseRepository.Item(UUID.randomUUID(), family, id, product.id(), items.size(),
                    product.unit(), quantity, price));
            response.add(new PurchaseDtos.ItemResponse(new PurchaseDtos.ProductResponse(product.id().toString(),
                    product.name(), product.category(), product.unit()), quantity.toPlainString(), price.toPlainString()));
            // Deduplicação antes do upsert: para a mesma descrição normalizada, vale a última linha da compra.
            if (descriptions.get(i) != null) {
                productByDescription.remove(descriptions.get(i));
                productByDescription.put(descriptions.get(i), product.id());
            }
            if (gtins.get(i) != null) {
                productByGtin.remove(gtins.get(i));
                productByGtin.put(gtins.get(i), product.id());
            }
        }
        purchases.insertPurchase(id, family, date, storeId, request.accessKey(), receiptTotal);
        for (var item : items) purchases.insertItem(item);
        mappings.upsert(family, productByDescription);
        mappings.upsertGtins(family, productByGtin);
        shoppingList.finishCycle(family);
        return new PurchaseDtos.PurchaseResponse(id.toString(), date.toString(),
                new PurchaseDtos.StoreResponse(storeId.toString(), storeName), response,
                receiptTotal == null ? null : receiptTotal.toPlainString());
    }

    private static Map<String, NewProduct> newProducts(List<NewProduct> requested) {
        Map<String, NewProduct> result = new LinkedHashMap<>();
        if (requested == null) return result;
        for (NewProduct product : requested) {
            if (product == null || product.key() == null || product.key().isEmpty()
                    || product.key().length() > MAX_NEW_PRODUCT_KEY || result.putIfAbsent(product.key(), product) != null) {
                throw invalid();
            }
        }
        return result;
    }

    private static String description(String value) {
        if (value == null) return null;
        String normalized = ReceiptDescription.normalize(value);
        if (!ReceiptDescription.isValidNormalized(normalized)) throw invalid();
        return normalized;
    }

    /** Nome único na confirmação (Feature 036, Q6): recusa tudo antes de gravar; o cadastro manual não é afetado. */
    private void refuseRepeatedNames(UUID user, Iterable<NewProduct> newProducts) {
        Set<String> keys = new HashSet<>();
        boolean any = false;
        for (NewProduct product : newProducts) {
            any = true;
            if (!keys.add(NameKey.of(product.name()))) throw repeatedName();
        }
        if (!any) return;
        for (Product existing : products.list(user)) {
            if (keys.contains(NameKey.of(existing.name()))) throw repeatedName();
        }
    }

    private static FamilyOperationException repeatedName() {
        return new FamilyOperationException("purchase.duplicate_product", false);
    }

    private static String gtin(String value) {
        if (value == null) return null;
        return Gtin.normalize(value).orElseThrow(PurchaseService::invalid);
    }

    /** Corpo do PUT: substitui data, mercado e itens; não cria cadastros nem toca em chave de acesso ou associações. */
    public record UpdateRequest(String date, UUID storeId, List<ItemRequest> items) {}

    /**
     * Edita a compra por inteiro numa transação (Feature 020). A compra fica bloqueada até o fim, serializando
     * edições e exclusões concorrentes. Toda a validação acontece antes da primeira gravação.
     */
    @Transactional
    public PurchaseDtos.PurchaseResponse update(UUID user, UUID id, UpdateRequest request) {
        UUID family = family(user);
        if (!purchases.lockPurchase(family, id)) throw CatalogException.notFound(NOT_FOUND);
        LocalDate date = date(request.date());
        if (request.storeId() == null || request.items() == null || request.items().isEmpty()) throw invalid();
        String storeName = purchases.findStore(family, request.storeId()).orElseThrow(PurchaseService::unavailable);
        List<PurchaseRepository.Product> found = new ArrayList<>();
        List<BigDecimal[]> values = new ArrayList<>();
        for (ItemRequest item : request.items()) {
            if (item.productId() == null || item.newProductKey() != null) throw invalid();
            values.add(new BigDecimal[] {quantity(item.quantity()), unitPrice(item.unitPrice())});
            found.add(purchases.findProduct(family, item.productId()).orElseThrow(PurchaseService::unavailable));
        }
        List<PurchaseDtos.ItemResponse> response = new ArrayList<>();
        try {
            purchases.deleteItems(family, id);
            for (int i = 0; i < found.size(); i++) {
                var product = found.get(i);
                purchases.insertItem(new PurchaseRepository.Item(UUID.randomUUID(), family, id, product.id(), i,
                        product.unit(), values.get(i)[0], values.get(i)[1]));
                response.add(new PurchaseDtos.ItemResponse(new PurchaseDtos.ProductResponse(product.id().toString(),
                        product.name(), product.category(), product.unit()), values.get(i)[0].toPlainString(),
                        values.get(i)[1].toPlainString()));
            }
            purchases.updatePurchase(family, id, date, request.storeId());
        } catch (DataIntegrityViolationException exception) {
            throw unavailable();
        }
        return new PurchaseDtos.PurchaseResponse(id.toString(), date.toString(),
                new PurchaseDtos.StoreResponse(request.storeId().toString(), storeName), response,
                purchases.receiptTotal(family, id).orElse(null));
    }

    /**
     * Completa o total da nota de compra já importada (Feature 089, R6): a mais antiga sem total da chave; nunca
     * sobrescreve nem cria compra.
     */
    @Transactional
    public PurchaseDtos.PurchaseResponse completeReceiptTotal(UUID user, String accessKey, String total) {
        UUID family = family(user);
        if (accessKey == null || !AccessKey.isValidSaoPauloNfce(accessKey)) throw invalid();
        BigDecimal value = receiptTotal(total);
        List<UUID> missing = purchases.findByAccessKey(family, accessKey);
        if (missing.isEmpty()) {
            if (!purchases.existsAccessKey(family, accessKey)) throw CatalogException.notFound(NOT_FOUND);
            throw new FamilyOperationException("purchase.receipt_total_set", true);
        }
        purchases.setReceiptTotal(family, missing.get(0), value);
        return purchases.find(family, missing.get(0)).orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
    }

    /** Exclui a compra e seus itens; a chave de acesso some com a linha, liberando a reimportação. */
    @Transactional
    public void delete(UUID user, UUID id) {
        UUID family = family(user);
        if (!purchases.lockPurchase(family, id)) throw CatalogException.notFound(NOT_FOUND);
        purchases.deleteItems(family, id);
        purchases.deletePurchase(family, id);
    }

    private static FamilyOperationException unavailable() {
        return new FamilyOperationException("purchase.references_unavailable", false);
    }

    public List<PurchaseDtos.PurchaseResponse> list(UUID user) {
        return purchases.list(family(user));
    }

    private UUID family(UUID user) {
        return families.findByUserId(user)
                .orElseThrow(() -> new FamilyOperationException("family.not_found", true)).id();
    }
}
