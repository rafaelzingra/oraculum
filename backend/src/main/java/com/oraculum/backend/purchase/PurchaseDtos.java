package com.oraculum.backend.purchase;

import com.oraculum.backend.i18n.Messages;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

public final class PurchaseDtos {
    private PurchaseDtos() {}

    public record StoreResponse(String id, String name) {}
    public record ProductResponse(String id, String name, String category, String unit) {}
    public record ItemResponse(ProductResponse product, String quantity, String unitPrice) {}
    /** {@code itemCount} e {@code total} são derivados de {@code items} num só lugar; nada é gravado. */
    public record PurchaseResponse(String id, String date, StoreResponse store, List<ItemResponse> items,
                                   int itemCount, String total) {
        public PurchaseResponse(String id, String date, StoreResponse store, List<ItemResponse> items) {
            this(id, date, store, items, items.size(), total(items));
        }

        /** Soma de quantidade x preço, arredondando cada item a duas casas (HALF_UP) antes de somar. */
        static String total(List<ItemResponse> items) {
            BigDecimal sum = BigDecimal.ZERO.setScale(2);
            for (ItemResponse item : items) {
                sum = sum.add(new BigDecimal(item.quantity()).multiply(new BigDecimal(item.unitPrice()))
                        .setScale(2, RoundingMode.HALF_UP));
            }
            return sum.toPlainString();
        }
    }
    public record ErrorResponse(String error, String code) {
        public ErrorResponse {
            error = Messages.text(error);
        }

        public ErrorResponse(String error) {
            this(error, "MUTATION_REJECTED");
        }
    }
}
