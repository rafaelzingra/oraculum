package com.oraculum.backend.pantry;

import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.oraculum.backend.family.FamilyOperationException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/pantry")
public class PantryController {
    private static final String INVALID = "Dados de despensa inválidos.";
    private final PantryService pantry;

    public PantryController(PantryService pantry) {
        this.pantry = pantry;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication, HttpServletRequest httpRequest) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if (!httpRequest.getParameterMap().isEmpty()) {
            return rejected(HttpStatus.BAD_REQUEST, INVALID, "MUTATION_REJECTED");
        }
        try {
            return ResponseEntity.ok(pantry.list(user));
        } catch (FamilyOperationException exception) {
            return rejected(HttpStatus.CONFLICT, exception.getMessage(), "MUTATION_REJECTED");
        }
    }

    @PutMapping("/products/{productId}/adjustment")
    public ResponseEntity<?> adjust(Authentication authentication, HttpServletRequest httpRequest,
                                    @PathVariable String productId, @RequestBody(required = false) JsonNode request) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        UUID product = parseId(productId);
        if (product == null || !httpRequest.getParameterMap().isEmpty() || request == null || !request.isObject()
                || request.size() != 1 || !request.hasNonNull("action") || !request.get("action").isTextual()) {
            return rejected(HttpStatus.BAD_REQUEST, INVALID, "MUTATION_REJECTED");
        }
        try {
            return ResponseEntity.ok(pantry.adjust(user, product, request.get("action").textValue()));
        } catch (PantryService.PantryNotFoundException exception) {
            return rejected(HttpStatus.NOT_FOUND, exception.getMessage(), "NOT_FOUND");
        } catch (FamilyOperationException exception) {
            HttpStatus status = exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
            return rejected(status, exception.getMessage(), "MUTATION_REJECTED");
        }
    }

    @PutMapping("/products/{productId}/removal")
    public ResponseEntity<?> remove(Authentication authentication, HttpServletRequest httpRequest,
                                    @PathVariable String productId) {
        return removal(authentication, httpRequest, productId, true);
    }

    @DeleteMapping("/products/{productId}/removal")
    public ResponseEntity<?> undoRemoval(Authentication authentication, HttpServletRequest httpRequest,
                                         @PathVariable String productId) {
        return removal(authentication, httpRequest, productId, false);
    }

    private ResponseEntity<?> removal(Authentication authentication, HttpServletRequest httpRequest, String productId,
                                      boolean remove) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        UUID product = parseId(productId);
        if (product == null || !httpRequest.getParameterMap().isEmpty() || httpRequest.getContentLengthLong() > 0
                || httpRequest.getHeader("Transfer-Encoding") != null) {
            return rejected(HttpStatus.BAD_REQUEST, INVALID, "MUTATION_REJECTED");
        }
        try {
            if (remove) {
                pantry.remove(user, product);
            } else {
                pantry.undoRemoval(user, product);
            }
            return ResponseEntity.noContent().build();
        } catch (PantryService.PantryNotFoundException exception) {
            return rejected(HttpStatus.NOT_FOUND, exception.getMessage(), "NOT_FOUND");
        } catch (FamilyOperationException exception) {
            HttpStatus status = exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
            return rejected(status, exception.getMessage(), "MUTATION_REJECTED");
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<PantryDtos.ErrorResponse> malformed() {
        return rejected(HttpStatus.BAD_REQUEST, INVALID, "MUTATION_REJECTED");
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

    private ResponseEntity<PantryDtos.ErrorResponse> rejected(HttpStatus status, String message, String code) {
        return ResponseEntity.status(status).body(new PantryDtos.ErrorResponse(message, code));
    }
}
