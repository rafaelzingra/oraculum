package com.oraculum.backend.purchase;

import java.util.List;

public final class PurchaseDtos {
    private PurchaseDtos() {}

    public record StoreResponse(String id, String name) {}
    public record ProductResponse(String id, String name, String category, String unit) {}
    public record ItemResponse(ProductResponse product, String quantity, String unitPrice) {}
    public record PurchaseResponse(String id, String date, StoreResponse store, List<ItemResponse> items) {}
    public record ErrorResponse(String error, String code) {
        public ErrorResponse(String error) {
            this(error, "MUTATION_REJECTED");
        }
    }
}
