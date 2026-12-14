package com.oraculum.backend.recipe;

import java.util.List;

public final class RecipeDtos {
    private RecipeDtos() {}

    public record IngredientResponse(String name, String quantity, boolean basic, boolean available) {}
    public record SuggestionResponse(String id, String name, int prepMinutes, String difficulty, int servings,
                                     int availableCount, int missingCount, List<IngredientResponse> ingredients,
                                     List<String> steps) {}
    public record ErrorResponse(String error, String code) {}
}
