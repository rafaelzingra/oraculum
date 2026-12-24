package com.oraculum.backend.recipe;

import java.util.UUID;

import com.oraculum.backend.family.FamilyOperationException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/recipes/suggestions")
public class RecipeController {
    private final RecipeService recipes;

    public RecipeController(RecipeService recipes) {
        this.recipes = recipes;
    }

    @GetMapping
    public ResponseEntity<?> suggestions(Authentication authentication, HttpServletRequest httpRequest) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        var parameters = httpRequest.getParameterMap();
        String[] values = parameters.get("q");
        boolean otherKey = parameters.size() > (values == null ? 0 : 1);
        if (otherKey || (values != null && (values.length != 1 || values[0].length() > 80))) {
            return rejected(HttpStatus.BAD_REQUEST, "recipe.invalid");
        }
        try {
            return ResponseEntity.ok(recipes.suggestions(user, values == null ? null : values[0]));
        } catch (FamilyOperationException exception) {
            return rejected(HttpStatus.CONFLICT, exception.getMessage());
        }
    }

    private UUID authenticatedUserId(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) {
            return null;
        }
        try {
            return UUID.fromString(authentication.getPrincipal().toString());
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

    private ResponseEntity<RecipeDtos.ErrorResponse> rejected(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(new RecipeDtos.ErrorResponse(message, "MUTATION_REJECTED"));
    }
}
