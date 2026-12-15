package com.oraculum.backend.shoppinglist;

public final class ShoppingListDtos {
    private ShoppingListDtos() {
    }

    public record ItemResponse(String id, String productId, String name, String category, String unit, String status,
                              boolean fixed, String photoUrl, boolean photoPending) {
    }

    public record DeleteResponse(String id, boolean deleted) {
    }

    public record ErrorResponse(String error, String code) {
        public ErrorResponse(String error) {
            this(error, "MUTATION_REJECTED");
        }
    }
}
