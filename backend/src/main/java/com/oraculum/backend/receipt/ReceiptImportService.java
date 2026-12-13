package com.oraculum.backend.receipt;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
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

    /** {@code matchSource}: "description", "gtin" ou "similarity"; nulo quando não há produto sugerido. */
    public record ItemDraft(String description, String quantity, String unit, String unitPrice,
                            ProductDraft suggestedProduct, String gtin, String matchSource) {}

    public record Draft(String accessKey, String issueDate, String issuerName, boolean alreadyImported,
                        List<ItemDraft> items) {}

    private final FamilyRepository families;
    private final SefazClient sefaz;
    private final SefazSpReceiptParser parser;
    private final ReceiptMappingRepository mappings;
    private final PurchaseRepository purchases;
    private final ProductRepository products;

    public ReceiptImportService(FamilyRepository families, SefazClient sefaz, SefazSpReceiptParser parser,
                                ReceiptMappingRepository mappings, PurchaseRepository purchases,
                                ProductRepository products) {
        this.families = families;
        this.sefaz = sefaz;
        this.parser = parser;
        this.mappings = mappings;
        this.purchases = purchases;
        this.products = products;
    }

    public Draft draft(UUID user, String qrText) {
        UUID family = families.findByUserId(user)
                .orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true)).id();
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
        List<ItemDraft> items = new ArrayList<>();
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
                    var found = similar.get();
                    suggestion = new ReceiptMappingRepository.SuggestedProduct(found.id(), found.name(),
                            found.category(), found.unit());
                    source = "similarity";
                }
            }
            items.add(new ItemDraft(item.description(), item.quantity(), item.unit(), item.unitPrice(),
                    suggestion == null ? null : new ProductDraft(suggestion.id().toString(), suggestion.name(),
                            suggestion.category(), suggestion.unit()), gtin, source));
        }
        return new Draft(qr.accessKey(), receipt.issueDate().toString(), receipt.issuerName(),
                purchases.existsAccessKey(family, qr.accessKey()), List.copyOf(items));
    }
}
