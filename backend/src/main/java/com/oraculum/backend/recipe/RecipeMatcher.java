package com.oraculum.backend.recipe;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/** Casa receitas com a despensa estimada (classe pura). */
public final class RecipeMatcher {
    public record PantryItem(String name, String status) {}

    private static final Comparator<RecipeDtos.SuggestionResponse> ORDER =
            Comparator.comparingInt(RecipeDtos.SuggestionResponse::missingCount)
                    .thenComparing((a, b) -> Long.compare(
                            (long) b.availableCount() * (a.availableCount() + a.missingCount()),
                            (long) a.availableCount() * (b.availableCount() + b.missingCount())))
                    .thenComparing(RecipeDtos.SuggestionResponse::name);

    private RecipeMatcher() {}

    public static List<RecipeDtos.SuggestionResponse> match(List<RecipeCatalog.Recipe> recipes,
                                                            List<PantryItem> pantry) {
        List<String> names = pantryNames(pantry);
        List<RecipeDtos.SuggestionResponse> result = new ArrayList<>();
        for (RecipeCatalog.Recipe recipe : recipes) {
            RecipeDtos.SuggestionResponse suggestion = build(recipe, names, null);
            if (suggestion.availableCount() > 0) {
                result.add(suggestion);
            }
        }
        result.sort(ORDER);
        return result;
    }

    /** Busca no catálogo inteiro: grupo "nome" primeiro, depois o grupo "ingrediente". */
    public static List<RecipeDtos.SuggestionResponse> search(List<RecipeCatalog.Recipe> recipes,
                                                             List<PantryItem> pantry, String query) {
        List<String> words = List.of(normalize(query).split(" "));
        List<String> names = pantryNames(pantry);
        List<RecipeDtos.SuggestionResponse> byName = new ArrayList<>();
        List<RecipeDtos.SuggestionResponse> byIngredient = new ArrayList<>();
        for (RecipeCatalog.Recipe recipe : recipes) {
            String recipeName = " " + normalize(recipe.name());
            boolean all = true;
            List<String> uncovered = new ArrayList<>();
            for (String word : words) {
                if (recipeName.contains(" " + word)) {
                    continue;
                }
                uncovered.add(word);
                if (firstIngredient(recipe, List.of(word)) == null) {
                    all = false;
                    break;
                }
            }
            if (!all) {
                continue;
            }
            if (uncovered.isEmpty()) {
                byName.add(build(recipe, names, null));
            } else {
                byIngredient.add(build(recipe, names, firstIngredient(recipe, uncovered)));
            }
        }
        byName.sort(ORDER);
        byIngredient.sort(ORDER);
        byName.addAll(byIngredient);
        return byName;
    }

    private static String firstIngredient(RecipeCatalog.Recipe recipe, List<String> words) {
        for (RecipeCatalog.Ingredient ingredient : recipe.ingredients()) {
            String text = " " + normalize(ingredient.name());
            for (String word : words) {
                if (text.contains(" " + word)) {
                    return ingredient.name();
                }
            }
        }
        return null;
    }

    private static List<String> pantryNames(List<PantryItem> pantry) {
        List<String> names = new ArrayList<>();
        for (PantryItem item : pantry) {
            if ("in_stock".equals(item.status()) || "running_low".equals(item.status())) {
                names.add(" " + normalize(item.name()) + " ");
            }
        }
        return names;
    }

    private static RecipeDtos.SuggestionResponse build(RecipeCatalog.Recipe recipe, List<String> names,
                                                       String matchedIngredient) {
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
        return new RecipeDtos.SuggestionResponse(recipe.id(), recipe.name(), recipe.prepMinutes(),
                recipe.difficulty(), recipe.servings(), available, missing, ingredients, recipe.steps(),
                matchedIngredient);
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
