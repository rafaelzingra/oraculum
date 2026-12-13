package com.oraculum.backend.recipe;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/** Casa receitas com a despensa estimada (classe pura). */
public final class RecipeMatcher {
    public record PantryItem(String name, String status) {}

    private RecipeMatcher() {}

    public static List<RecipeDtos.SuggestionResponse> match(List<RecipeCatalog.Recipe> recipes,
                                                            List<PantryItem> pantry) {
        List<String> names = new ArrayList<>();
        for (PantryItem item : pantry) {
            if ("in_stock".equals(item.status()) || "running_low".equals(item.status())) {
                names.add(" " + normalize(item.name()) + " ");
            }
        }
        List<RecipeDtos.SuggestionResponse> result = new ArrayList<>();
        for (RecipeCatalog.Recipe recipe : recipes) {
            int available = 0;
            int missing = 0;
            List<RecipeDtos.IngredientResponse> ingredients = new ArrayList<>();
            for (RecipeCatalog.Ingredient ingredient : recipe.ingredients()) {
                boolean has = ingredient.basic() || hasAny(names, ingredient.aliases());
                if (!ingredient.basic()) {
                    if (has) {
                        available++;
                    } else {
                        missing++;
                    }
                }
                ingredients.add(new RecipeDtos.IngredientResponse(ingredient.name(), ingredient.quantity(),
                        ingredient.basic(), has));
            }
            if (available > 0) {
                result.add(new RecipeDtos.SuggestionResponse(recipe.id(), recipe.name(), recipe.prepMinutes(),
                        recipe.difficulty(), recipe.servings(), available, missing, ingredients, recipe.steps()));
            }
        }
        result.sort(Comparator.comparingInt(RecipeDtos.SuggestionResponse::missingCount)
                .thenComparing((a, b) -> Long.compare(
                        (long) b.availableCount() * (a.availableCount() + a.missingCount()),
                        (long) a.availableCount() * (b.availableCount() + b.missingCount())))
                .thenComparing(RecipeDtos.SuggestionResponse::name));
        return result;
    }

    private static boolean hasAny(List<String> names, List<String> aliases) {
        for (String alias : aliases) {
            String needle = " " + normalize(alias) + " ";
            for (String name : names) {
                if (name.contains(needle)) {
                    return true;
                }
            }
        }
        return false;
    }

    /** Minúsculas, sem acento, não alfanumérico vira espaço, espaços colapsados. */
    public static String normalize(String value) {
        String decomposed = Normalizer.normalize(value.toLowerCase(Locale.ROOT), Normalizer.Form.NFD);
        return decomposed.replaceAll("\\p{M}+", "").replaceAll("[^a-z0-9]+", " ").trim();
    }
}
