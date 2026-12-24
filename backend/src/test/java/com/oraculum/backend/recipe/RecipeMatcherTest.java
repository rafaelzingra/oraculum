package com.oraculum.backend.recipe;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import com.oraculum.backend.recipe.RecipeCatalog.Ingredient;
import com.oraculum.backend.recipe.RecipeCatalog.Recipe;
import com.oraculum.backend.recipe.RecipeMatcher.PantryItem;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class RecipeMatcherTest {
    private static Ingredient ing(String name, String... aliases) {
        return new Ingredient(name, "1", List.of(aliases), false);
    }

    private static Recipe recipe(String id, String name, Ingredient... ingredients) {
        return new Recipe(id, name, 10, "easy", 2, List.of(ingredients), List.of("Cozinhe."));
    }

    private static PantryItem item(String name, String status) {
        return new PantryItem(name, status);
    }

    private static List<RecipeDtos.SuggestionResponse> match(List<Recipe> recipes, PantryItem... items) {
        return RecipeMatcher.match(recipes, List.of(items));
    }

    @Test
    void matchesWholeWordsOnly() {
        Recipe r = recipe("a", "A", ing("Arroz", "arroz"));
        assertTrue(match(List.of(r), item("Arrozal", "in_stock")).isEmpty());
        assertEquals(1, match(List.of(r), item("Arroz integral tipo 1", "in_stock")).size());
    }

    @Test
    void ignoresAccentsCaseAndPunctuation() {
        Recipe r = recipe("a", "A", ing("Feijão", "feijao"), ing("Pão", "pao frances"));
        var result = match(List.of(r), item("FEIJÃO-preto", "in_stock"), item("Pão Francês", "in_stock"));
        assertEquals(2, result.get(0).availableCount());
    }

    @Test
    void runningLowCountsAndOutOfStockDoesNot() {
        Recipe r = recipe("a", "A", ing("Arroz", "arroz"), ing("Feijão", "feijao"));
        var result = match(List.of(r), item("Arroz", "running_low"), item("Feijao", "out_of_stock"));
        assertEquals(1, result.get(0).availableCount());
        assertEquals(1, result.get(0).missingCount());
        assertFalse(result.get(0).ingredients().get(1).available());
    }

    @Test
    void basicIngredientsAreAvailableAndNotCounted() {
        Recipe r = recipe("a", "A", ing("Arroz", "arroz"),
                new Ingredient("Sal", "a gosto", List.of(), true));
        var result = match(List.of(r), item("Arroz", "in_stock"));
        assertEquals(1, result.get(0).availableCount());
        assertEquals(0, result.get(0).missingCount());
        assertTrue(result.get(0).ingredients().get(1).available());
        assertTrue(result.get(0).ingredients().get(1).basic());
    }

    @Test
    void discardsRecipesWithZeroAvailable() {
        Recipe r = recipe("a", "A", ing("Arroz", "arroz"));
        assertTrue(match(List.of(r), item("Feijão", "in_stock")).isEmpty());
        assertTrue(match(List.of(r)).isEmpty());
    }

    private static List<RecipeDtos.SuggestionResponse> search(String q, Recipe... recipes) {
        return RecipeMatcher.search(List.of(recipes), List.of(), q);
    }

    @Test
    void searchPutsNameGroupFirstWithoutDuplicatesAndMarksMatchedIngredient() {
        Recipe byIngredient = recipe("a", "Aaa", ing("Creme de leite", "creme de leite"), ing("Leite", "leite"));
        Recipe byName = recipe("b", "Arroz doce de leite", ing("Arroz", "arroz"), ing("Leite", "leite"));
        var result = search("LEITÊ", byIngredient, byName);
        assertEquals(List.of("Arroz doce de leite", "Aaa"),
                result.stream().map(RecipeDtos.SuggestionResponse::name).toList());
        assertEquals(null, result.get(0).matchedIngredient());
        assertEquals("Creme de leite", result.get(1).matchedIngredient());
        assertEquals(0, result.get(1).availableCount());
    }

    @Test
    void searchMatchesWordStartsAndEveryWordAndBasicIngredients() {
        Recipe r = recipe("a", "Bolo", ing("Arroz"), ing("Leite"),
                new Ingredient("Sal", "a gosto", List.of(), true));
        assertEquals(1, search("lei", r).size());
        assertEquals(1, search("arroz leite", r).size());
        assertEquals(1, search("sal", r).size());
        assertTrue(search("arroz feijao", r).isEmpty());
        assertTrue(search("ovo", recipe("n", "Novo", ing("Novidade"))).isEmpty());
    }

    @Test
    void ordersByMissingThenRatioThenName() {
        Recipe complete = recipe("c", "Zeta", ing("Arroz", "arroz"));
        Recipe oneMissingOfTwo = recipe("d", "Beta", ing("Arroz", "arroz"), ing("X", "x"));
        Recipe oneMissingOfThree = recipe("e", "Alfa", ing("Arroz", "arroz"), ing("Feijão", "feijao"),
                ing("X", "x"));
        Recipe twinB = recipe("f", "Gama", ing("Arroz", "arroz"), ing("X", "x"));
        Recipe twoMissing = recipe("g", "Aaa", ing("Arroz", "arroz"), ing("Y", "y"), ing("X", "x"));
        var result = match(List.of(twoMissing, twinB, oneMissingOfTwo, complete, oneMissingOfThree),
                item("Arroz", "in_stock"), item("Feijão", "in_stock"));
        assertEquals(List.of("Zeta", "Alfa", "Beta", "Gama", "Aaa"),
                result.stream().map(RecipeDtos.SuggestionResponse::name).toList());
    }
}
