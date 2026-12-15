package com.oraculum.backend.pantry;

import com.oraculum.backend.i18n.Messages;

public final class PantryDtos {
    private PantryDtos() {}

    public record ItemResponse(String productId, String name, String category, String unit, String status,
                               boolean adjusted, String lastPurchaseDate, String photoUrl,
                               boolean photoPending) {}
    public record ErrorResponse(String error, String code) {
        public ErrorResponse {
            error = Messages.text(error);
        }
    }
}
