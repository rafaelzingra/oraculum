package com.oraculum.backend.product;

import com.oraculum.backend.i18n.Messages;

public final class ProductDtos {
    private ProductDtos() {
    }

    public record ProductResponse(String id, String name, String category, String unit, String photoUrl,
                                  boolean photoPending, String photographer, String photographerUrl) {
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
