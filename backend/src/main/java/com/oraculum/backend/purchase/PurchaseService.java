package com.oraculum.backend.purchase;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PurchaseService {
    public record ItemRequest(UUID productId, String quantity, String unitPrice) {}
    public record CreateRequest(String date, UUID storeId, List<ItemRequest> items) {}
    private static final Pattern DATE = Pattern.compile("[0-9]{4}-[0-9]{2}-[0-9]{2}");
    private final FamilyRepository families;
    private final PurchaseRepository purchases;

    public PurchaseService(FamilyRepository families, PurchaseRepository purchases) {
        this.families = families;
        this.purchases = purchases;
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

    private static BigDecimal decimal(String value, int scale, boolean positive) {
        if (value == null || !value.matches("[0-9]+(\\.[0-9]{1," + scale + "})?")) throw invalid();
        BigDecimal number = new BigDecimal(value);
        if (number.compareTo(new BigDecimal("999999." + "9".repeat(scale))) > 0
                || number.signum() < (positive ? 1 : 0)) throw invalid();
        return number.setScale(scale);
    }

    private static FamilyOperationException invalid() {
        return new FamilyOperationException("Dados de compra inválidos.", false);
    }

    @Transactional
    public PurchaseDtos.PurchaseResponse create(UUID user, CreateRequest request) {
        UUID family = family(user);
        LocalDate date = date(request.date());
        if (request.storeId() == null || request.items() == null || request.items().isEmpty()) throw invalid();
        String store = purchases.findStore(family, request.storeId())
                .orElseThrow(() -> new FamilyOperationException("Referências indisponíveis.", false));
        UUID id = UUID.randomUUID();
        List<PurchaseRepository.Item> items = new ArrayList<>();
        List<PurchaseDtos.ItemResponse> response = new ArrayList<>();
        for (ItemRequest requestItem : request.items()) {
            BigDecimal quantity = quantity(requestItem.quantity());
            BigDecimal price = unitPrice(requestItem.unitPrice());
            var product = purchases.findProduct(family, requestItem.productId())
                    .orElseThrow(() -> new FamilyOperationException("Referências indisponíveis.", false));
            items.add(new PurchaseRepository.Item(UUID.randomUUID(), family, id, product.id(), items.size(),
                    product.unit(), quantity, price));
            response.add(new PurchaseDtos.ItemResponse(new PurchaseDtos.ProductResponse(product.id().toString(),
                    product.name(), product.category(), product.unit()), quantity.toPlainString(), price.toPlainString()));
        }
        purchases.insertPurchase(id, family, date, request.storeId());
        for (var item : items) purchases.insertItem(item);
        return new PurchaseDtos.PurchaseResponse(id.toString(), date.toString(),
                new PurchaseDtos.StoreResponse(request.storeId().toString(), store), response);
    }

    public List<PurchaseDtos.PurchaseResponse> list(UUID user) {
        return purchases.list(family(user));
    }

    private UUID family(UUID user) {
        return families.findByUserId(user)
                .orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true)).id();
    }
}
