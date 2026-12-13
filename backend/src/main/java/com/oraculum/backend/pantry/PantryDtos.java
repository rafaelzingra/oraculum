package com.oraculum.backend.pantry;

public final class PantryDtos {
    private PantryDtos() {}

    public record ItemResponse(String productId, String name, String category, String unit, String status,
                               boolean adjusted, String lastPurchaseDate) {}
    public record ErrorResponse(String error, String code) {}
}
