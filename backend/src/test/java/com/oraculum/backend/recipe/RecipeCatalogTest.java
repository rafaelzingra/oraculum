package com.oraculum.backend.recipe;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class RecipeCatalogTest {
    private static final String ING = "{\"name\":\"Arroz\",\"quantity\":\"1 xícara\",\"aliases\":[\"arroz\"],\"basic\":false}";

    private static String recipe(String id, String difficulty, String ingredient) {
        return "{\"id\":\"" + id + "\",\"name\":\"Prato\",\"prepMinutes\":10,\"difficulty\":\"" + difficulty
                + "\",\"servings\":2,\"ingredients\":[" + ingredient + "],\"steps\":[\"Cozinhe.\"]}";
    }

    private static IllegalStateException rejects(String json) {
        return assertThrows(IllegalStateException.class,
                () -> RecipeCatalog.parse(new ByteArrayInputStream(json.getBytes(StandardCharsets.UTF_8))));
    }

    @Test
    void realCatalogIsValid() {
        RecipeCatalog catalog = new RecipeCatalog();
        assertTrue(catalog.recipes().size() >= 25);
        assertTrue(catalog.recipes().stream().allMatch(r -> r.ingredients().stream().anyMatch(i -> !i.basic())));
    }

    @Test
    void acceptsAValidCatalog() throws Exception {
        var parsed = RecipeCatalog.parse(new ByteArrayInputStream(
                ("[" + recipe("prato-um", "easy", ING) + "]").getBytes(StandardCharsets.UTF_8)));
        assertEquals(1, parsed.size());
    }

    @Test
    void rejectsDuplicateIds() {
        rejects("[" + recipe("a", "easy", ING) + "," + recipe("a", "easy", ING) + "]");
    }

    @Test
    void rejectsInvalidDifficultyAndIds() {
        rejects("[" + recipe("a", "impossible", ING) + "]");
        rejects("[" + recipe("Bad Id", "easy", ING) + "]");
    }

    @Test
    void rejectsEmptyFieldsAndAliases() {
        rejects("[" + recipe("a", "easy", ING.replace("\"Arroz\"", "\"\"")) + "]");
        rejects("[" + recipe("a", "easy", ING.replace("[\"arroz\"]", "[]")) + "]");
        rejects("[" + recipe("a", "easy", ING.replace("[\"arroz\"]", "[\"Arroz\"]")) + "]");
        rejects("[" + recipe("a", "easy", ING).replace("\"Cozinhe.\"", "") + "]");
        rejects("[]");
    }

    @Test
    void rejectsRecipeWithOnlyBasicIngredients() {
        rejects("[" + recipe("a", "easy", ING.replace("false", "true")) + "]");
    }
}
