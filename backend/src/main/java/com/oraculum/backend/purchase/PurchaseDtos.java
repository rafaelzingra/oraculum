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
                                   int itemCount, String total, String receiptTotal, String undetailed) {
        public PurchaseResponse(String id, String date, StoreResponse store, List<ItemResponse> items) {
            this(id, date, store, items, null);
        }

        /** Com {@code receiptTotal}, o total da compra é ele e {@code undetailed} é a diferença para os itens. */
        public PurchaseResponse(String id, String date, StoreResponse store, List<ItemResponse> items,
                                String receiptTotal) {
            this(id, date, store, items, items.size(), receiptTotal == null ? total(items) : receiptTotal,
                    receiptTotal, undetailed(items, receiptTotal));
        }

        private static String undetailed(List<ItemResponse> items, String receiptTotal) {
            if (receiptTotal == null) return "0.00";
            return new BigDecimal(receiptTotal).subtract(new BigDecimal(total(items))).toPlainString();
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
