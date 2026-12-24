package com.oraculum.backend.recipe;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.oraculum.backend.i18n.Messages;
import java.util.List;

public final class RecipeDtos {
    private RecipeDtos() {}

    public record IngredientResponse(String name, String quantity, boolean basic, boolean available) {}
    public record SuggestionResponse(String id, String name, int prepMinutes, String difficulty, int servings,
                                     int availableCount, int missingCount, List<IngredientResponse> ingredients,
                                     List<String> steps,
                                     @JsonInclude(JsonInclude.Include.NON_NULL) String matchedIngredient) {}
    public record ErrorResponse(String error, String code) {
        public ErrorResponse {
            error = Messages.text(error);
        }
    }
}
