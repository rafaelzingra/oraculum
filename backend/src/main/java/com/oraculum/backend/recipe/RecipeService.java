package com.oraculum.backend.recipe;

import java.util.List;
import java.util.UUID;

import com.oraculum.backend.pantry.PantryService;
import org.springframework.stereotype.Service;

@Service
public class RecipeService {
    private final PantryService pantry;
    private final RecipeCatalog catalog;

    public RecipeService(PantryService pantry, RecipeCatalog catalog) {
        this.pantry = pantry;
        this.catalog = catalog;
    }

    public List<RecipeDtos.SuggestionResponse> suggestions(UUID userId) {
        List<RecipeMatcher.PantryItem> items = pantry.list(userId).stream()
                .map(item -> new RecipeMatcher.PantryItem(item.name(), item.status())).toList();
        return RecipeMatcher.match(catalog.recipes(), items);
    }
}
