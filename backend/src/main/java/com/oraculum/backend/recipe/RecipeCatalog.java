package com.oraculum.backend.recipe;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/** Catálogo de receitas em arquivo, validado na subida. */
@Component
public class RecipeCatalog {
    static final String RESOURCE = "recipes/catalog.json";
    private static final Pattern ID = Pattern.compile("[a-z0-9]+(-[a-z0-9]+)*");
    private static final Set<String> DIFFICULTIES = Set.of("easy", "medium", "hard");

    public record Ingredient(String name, String quantity, List<String> aliases, boolean basic) {}

    public record Recipe(String id, String name, int prepMinutes, String difficulty, int servings,
                         List<Ingredient> ingredients, List<String> steps) {}

    private final List<Recipe> recipes;

    public RecipeCatalog() {
        try (InputStream in = new ClassPathResource(RESOURCE).getInputStream()) {
            this.recipes = parse(in);
        } catch (IOException | tools.jackson.core.JacksonException exception) {
            throw new IllegalStateException("Catálogo de receitas ilegível: " + exception.getMessage(), exception);
        }
    }

    public RecipeCatalog(List<Recipe> recipes) {
        validate(recipes);
        this.recipes = List.copyOf(recipes);
    }

    public List<Recipe> recipes() {
        return recipes;
    }

    static List<Recipe> parse(InputStream in) throws IOException {
        List<Recipe> parsed = new ObjectMapper().readValue(in, new TypeReference<List<Recipe>>() {});
        validate(parsed);
        return List.copyOf(parsed);
    }

    private static void validate(List<Recipe> list) {
        if (list == null || list.isEmpty()) {
            throw invalid("catálogo vazio");
        }
        Set<String> ids = new HashSet<>();
        for (Recipe recipe : list) {
            if (recipe == null || blank(recipe.id()) || !ID.matcher(recipe.id()).matches()) {
                throw invalid("id inválido");
            }
            String where = "receita " + recipe.id();
            if (!ids.add(recipe.id())) {
                throw invalid("id duplicado " + recipe.id());
            }
            if (blank(recipe.name()) || recipe.prepMinutes() <= 0 || recipe.servings() <= 0) {
                throw invalid("campo inválido em " + where);
            }
            if (recipe.difficulty() == null || !DIFFICULTIES.contains(recipe.difficulty())) {
                throw invalid("dificuldade inválida em " + where);
            }
            if (recipe.steps() == null || recipe.steps().isEmpty() || recipe.steps().stream().anyMatch(RecipeCatalog::blank)) {
                throw invalid("passos vazios em " + where);
            }
            validateIngredients(recipe, where);
        }
    }

    private static void validateIngredients(Recipe recipe, String where) {
        if (recipe.ingredients() == null || recipe.ingredients().isEmpty()) {
            throw invalid("ingredientes vazios em " + where);
        }
        boolean hasMatchable = false;
        for (Ingredient ingredient : recipe.ingredients()) {
            if (ingredient == null || blank(ingredient.name()) || blank(ingredient.quantity())) {
                throw invalid("ingrediente inválido em " + where);
            }
            if (!ingredient.basic()) {
                hasMatchable = true;
                List<String> aliases = ingredient.aliases();
                if (aliases == null || aliases.isEmpty() || aliases.stream().anyMatch(RecipeCatalog::blank)
                        || aliases.stream().anyMatch(a -> !a.equals(RecipeMatcher.normalize(a)))) {
                    throw invalid("apelidos inválidos em " + where + ", ingrediente " + ingredient.name());
                }
            }
        }
        if (!hasMatchable) {
            throw invalid("sem ingrediente não básico em " + where);
        }
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }

    private static IllegalStateException invalid(String message) {
        return new IllegalStateException("Catálogo de receitas inválido: " + message);
    }
}
