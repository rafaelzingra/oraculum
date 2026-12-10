package com.oraculum.backend.pantry;

import java.util.List;

public final class PantryDtos {
    private PantryDtos() {}

    public record ProductResponse(String id, String name, String category, String unit) {}
    public record EntryResponse(String id, String quantity, String recordedAt) {}
    public record CreatedEntryResponse(String id, ProductResponse product, String quantity, String recordedAt) {}
    public record ProductPantryResponse(String id, String name, String category, String unit, String registeredTotal,
                                        List<EntryResponse> entries) {}
    public record ErrorResponse(String error, String code) {
        public ErrorResponse(String error) {
            this(error, "MUTATION_REJECTED");
        }
    }
}
