package com.oraculum.backend.shoppinglist;

import java.util.UUID;

import com.oraculum.backend.family.FamilyOperationException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/shopping-list/suggestions")
public class ShoppingSuggestionController {
    private static final String INVALID = "Dados de sugestão inválidos.";
    private final ShoppingSuggestionService suggestions;

    public ShoppingSuggestionController(ShoppingSuggestionService suggestions) {
        this.suggestions = suggestions;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication, HttpServletRequest request) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if (!request.getParameterMap().isEmpty()) {
            return rejected(HttpStatus.BAD_REQUEST, INVALID, "MUTATION_REJECTED");
        }
        try {
            return ResponseEntity.ok(suggestions.list(user));
        } catch (FamilyOperationException exception) {
            return rejected(HttpStatus.CONFLICT, exception.getMessage(), "MUTATION_REJECTED");
        }
    }

    @PutMapping("/{productId}/dismissal")
    public ResponseEntity<?> dismiss(Authentication authentication, HttpServletRequest request,
                                     @PathVariable String productId, @RequestBody(required = false) String body) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        UUID product = parseId(productId);
        if (product == null || !request.getParameterMap().isEmpty() || (body != null && !body.isEmpty())
                || request.getQueryString() != null) {
            return rejected(HttpStatus.BAD_REQUEST, INVALID, "MUTATION_REJECTED");
        }
        try {
            suggestions.dismiss(user, product);
            return ResponseEntity.noContent().build();
        } catch (ShoppingSuggestionService.SuggestionProductNotFoundException exception) {
            return rejected(HttpStatus.NOT_FOUND, exception.getMessage(), "NOT_FOUND");
        } catch (FamilyOperationException exception) {
            return rejected(HttpStatus.CONFLICT, exception.getMessage(), "MUTATION_REJECTED");
        }
    }

    private UUID parseId(String value) {
        try {
            UUID id = UUID.fromString(value);
            return id.toString().equalsIgnoreCase(value) ? id : null;
        } catch (IllegalArgumentException exception) {
            return null;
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

    private ResponseEntity<ShoppingListDtos.ErrorResponse> rejected(HttpStatus status, String message, String code) {
        return ResponseEntity.status(status).body(new ShoppingListDtos.ErrorResponse(message, code));
    }
}
