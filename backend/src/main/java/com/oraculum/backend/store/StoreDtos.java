package com.oraculum.backend.store;

public final class StoreDtos {
    private StoreDtos() {
    }

    public record StoreResponse(String id, String name) {
    }

    public record ErrorResponse(String error, String code) {
        public ErrorResponse(String error) {
            this(error, "MUTATION_REJECTED");
        }
    }
}
