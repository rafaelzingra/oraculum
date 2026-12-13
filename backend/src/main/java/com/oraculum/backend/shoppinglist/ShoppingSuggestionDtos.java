package com.oraculum.backend.shoppinglist;

public final class ShoppingSuggestionDtos {
    private ShoppingSuggestionDtos() {
    }

    public record Suggestion(String productId, String name, String category, String unit, String reason) {
    }
}
