package com.oraculum.backend.product;

public final class ProductDtos {
    private ProductDtos() {
    }

    public record ProductResponse(String id, String name, String category, String unit, String photoUrl,
                                  boolean photoPending, String photographer, String photographerUrl) {
    }

    public record ErrorResponse(String error, String code) {
        public ErrorResponse(String error) {
            this(error, "MUTATION_REJECTED");
        }
    }
}
