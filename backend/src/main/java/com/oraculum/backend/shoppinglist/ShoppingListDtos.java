package com.oraculum.backend.shoppinglist;

import com.oraculum.backend.i18n.Messages;

public final class ShoppingListDtos {
    private ShoppingListDtos() {
    }

    public record ItemResponse(String id, String productId, String name, String category, String unit, String status,
                              boolean fixed, String photoUrl, boolean photoPending, String addedAt,
                              boolean addedByMe, String addedByEmail) {
    }

    public record DeleteResponse(String id, boolean deleted) {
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
