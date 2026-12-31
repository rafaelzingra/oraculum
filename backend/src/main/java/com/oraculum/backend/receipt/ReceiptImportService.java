package com.oraculum.backend.receipt;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.product.Product;
import com.oraculum.backend.product.ProductRepository;
import com.oraculum.backend.purchase.PurchaseRepository;
import org.springframework.stereotype.Service;

/** Monta o rascunho de uma compra a partir do QR da NFC-e. Não grava nada (FR-004). */
@Service
public class ReceiptImportService {
    public record ProductDraft(String id, String name, String category, String unit) {}

    /** Sugestão de nome genérico e categoria da IA para item sem produto (Feature 037). */
    public record AiSuggestion(String name, String category) {}

    /**
     * {@code matchSource}: "description", "gtin", "similarity" ou "ai"; nulo quando não há produto sugerido.
     * {@code aiSuggestion} só vem preenchida quando não há produto sugerido.
     */
    public record ItemDraft(String description, String quantity, String unit, String unitPrice,
                            ProductDraft suggestedProduct, String gtin, String matchSource,
                            AiSuggestion aiSuggestion, String genericName, String genericCategory) {}

    public record StoreDraft(String id, String name) {}

    /**
     * {@code receiptTotal}: valor a pagar lido ({@code totalSource} "receipt") ou soma de todos os itens lidos
     * ("items"); {@code completable}: há compra da família com a chave e sem total (Feature 089).
     */
    public record Draft(String accessKey, String issueDate, String issuerName, boolean alreadyImported,
                        List<ItemDraft> items, String receiptTotal, String totalSource, boolean completable,
                        StoreDraft suggestedStore) {}

    private final FamilyRepository families;
    private final SefazClient sefaz;
    private final SefazSpReceiptParser parser;
    private final ReceiptMappingRepository mappings;
    private final PurchaseRepository purchases;
    private final ProductRepository products;
    private final DescriptionNormalizer normalizer;

    public ReceiptImportService(FamilyRepository families, SefazClient sefaz, SefazSpReceiptParser parser,
                                ReceiptMappingRepository mappings, PurchaseRepository purchases,
                                ProductRepository products, DescriptionNormalizer normalizer) {
        this.families = families;
        this.sefaz = sefaz;
        this.parser = parser;
        this.mappings = mappings;
        this.purchases = purchases;
        this.products = products;
        this.normalizer = normalizer;
    }

    public Draft draft(UUID user, String qrText) {
        UUID family = families.findByUserId(user)
                .orElseThrow(() -> new FamilyOperationException("family.not_found", true)).id();
        QrCode qr = QrCode.parse(qrText);
        SefazClient.Page page = sefaz.fetch(qr.uri());
        SefazSpReceiptParser.Receipt receipt = parser.parse(page.body(), page.charset());
        Set<String> descriptions = new LinkedHashSet<>();
        for (var item : receipt.items()) descriptions.add(ReceiptDescription.normalize(item.description()));
        var suggestions = mappings.findSuggestions(family, descriptions);
        List<Optional<String>> gtins = new ArrayList<>();
        Set<String> gtinSet = new LinkedHashSet<>();
        for (var item : receipt.items()) {
            Optional<String> gtin = Gtin.normalize(item.code());
            gtins.add(gtin);
            gtin.ifPresent(gtinSet::add);
        }
        var byGtin = mappings.findSuggestionsByGtin(family, gtinSet);
        List<Product> familyProducts = products.findByFamilyId(family);
        List<ReceiptMappingRepository.SuggestedProduct> found = new ArrayList<>();
        List<String> sources = new ArrayList<>();
        Set<String> pending = new LinkedHashSet<>();
        for (int i = 0; i < receipt.items().size(); i++) {
            var item = receipt.items().get(i);
            String gtin = gtins.get(i).orElse(null);
            var suggestion = suggestions.get(ReceiptDescription.normalize(item.description()));
            String source = suggestion == null ? null : "description";
            if (suggestion == null && gtin != null) {
                suggestion = byGtin.get(gtin);
                if (suggestion != null) source = "gtin";
            }
            if (suggestion == null) {
                var similar = ProductMatcher.match(item.description(), familyProducts);
                if (similar.isPresent()) {
                    var match = similar.get();
                    suggestion = new ReceiptMappingRepository.SuggestedProduct(match.id(), match.name(),
                            match.category(), match.unit());
                    source = "similarity";
                }
            }
            found.add(suggestion);
            sources.add(source);
            if (suggestion == null) pending.add(ReceiptDescription.normalize(item.description()));
        }
        var ai = pending.isEmpty() ? Map.<String, DescriptionNormalizer.Normalized>of()
                : normalize(List.copyOf(pending), familyProducts);
        List<ItemDraft> items = new ArrayList<>();
        for (int i = 0; i < receipt.items().size(); i++) {
            var item = receipt.items().get(i);
            var suggestion = found.get(i);
            String source = sources.get(i);
            AiSuggestion aiSuggestion = null;
            String genericName = null;
            String genericCategory = null;
            if (suggestion == null) {
                var group = GenericName.group(item.description());
                String local = GenericName.nameFor(item.description());
                genericName = local.isEmpty() ? null : local;
                genericCategory = group.isPresent() ? GenericName.CATEGORY : null;
                var normalized = ai.get(ReceiptDescription.normalize(item.description()));
                if (normalized != null && !(GenericName.isExcluded(item.description())
                        && GenericName.isGeneric(normalized.name()))) {
                    String name = group.orElseGet(() -> GenericName.stripPackaging(normalized.name()));
                    String category = normalized.category() == null && group.isPresent() ? GenericName.CATEGORY
                            : normalized.category();
                    if (name.codePointCount(0, name.length()) >= 2) {
                        String key = NameKey.of(name);
                        var existing = familyProducts.stream()
                                .filter(product -> NameKey.of(product.name()).equals(key)).findFirst();
                        if (existing.isPresent()) {
                            var product = existing.get();
                            suggestion = new ReceiptMappingRepository.SuggestedProduct(product.id(), product.name(),
                                    product.category(), product.unit());
                            source = "ai";
                        } else {
                            aiSuggestion = new AiSuggestion(name, category);
                        }
                    }
                }
            }
            if (suggestion != null) {
                genericName = null;
                genericCategory = null;
            }
            items.add(new ItemDraft(item.description(), item.quantity(), item.unit(), item.unitPrice(),
                    suggestion == null ? null : draft(suggestion), gtins.get(i).orElse(null), source,
                    aiSuggestion, genericName, genericCategory));
        }
        boolean read = receipt.paidTotal() != null;
        return new Draft(qr.accessKey(), receipt.issueDate().toString(), receipt.issuerName(),
                purchases.existsAccessKey(family, qr.accessKey()), List.copyOf(items),
                read ? receipt.paidTotal() : itemsTotal(receipt.items()), read ? "receipt" : "items",
                purchases.receiptTotalMissing(family, qr.accessKey()), suggestStore(family, qr.accessKey()));
    }

    /** Soma de todos os itens lidos, cada um arredondado a 2 casas (HALF_UP), como o total da compra. */
    private static String itemsTotal(List<SefazSpReceiptParser.Item> items) {
        BigDecimal sum = BigDecimal.ZERO.setScale(2);
        for (var item : items) {
            sum = sum.add(new BigDecimal(item.quantity()).multiply(new BigDecimal(item.unitPrice()))
                    .setScale(2, RoundingMode.HALF_UP));
        }
        return sum.toPlainString();
    }

    /** Mercado já usado pela família para este emitente (CNPJ exato, depois rede); falha vira sem sugestão. */
    private StoreDraft suggestStore(UUID family, String accessKey) {
        try {
            var exact = purchases.findStoreByCnpj(family, AccessKey.cnpj(accessKey));
            if (exact.isPresent()) return new StoreDraft(exact.get().id().toString(), exact.get().name());
            var network = purchases.findStoresByCnpjRoot(family, AccessKey.cnpjRoot(accessKey));
            if (network.size() == 1) return new StoreDraft(network.get(0).id().toString(), network.get(0).name());
            return null;
        } catch (RuntimeException exception) {
            return null;
        }
    }

    private static ProductDraft draft(ReceiptMappingRepository.SuggestedProduct suggestion) {
        return new ProductDraft(suggestion.id().toString(), suggestion.name(), suggestion.category(),
                suggestion.unit());
    }

    /** A IA nunca derruba o rascunho: qualquer falha vira "sem sugestão". */
    private Map<String, DescriptionNormalizer.Normalized> normalize(List<String> descriptions,
                                                                    List<Product> familyProducts) {
        try {
            var result = normalizer.normalize(descriptions, familyProducts);
            return result == null ? Map.of() : result;
        } catch (RuntimeException exception) {
            return Map.of();
        }
    }
}
