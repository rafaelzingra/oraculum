package com.oraculum.backend.pantry;

import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.oraculum.backend.family.FamilyOperationException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/pantry")
public class PantryController {
    private final PantryService pantry;

    public PantryController(PantryService pantry) {
        this.pantry = pantry;
    }

    @PostMapping("/entries")
    public ResponseEntity<?> create(Authentication authentication, HttpServletRequest httpRequest,
                                    @RequestBody(required = false) JsonNode request) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            if (!httpRequest.getParameterMap().isEmpty() || !hasFields(request, "productId", "quantity")
                    || !request.get("productId").isTextual() || !request.get("quantity").isTextual()) {
                return rejected(HttpStatus.BAD_REQUEST, "Dados de despensa inválidos.");
            }
            PantryService.CreateRequest input = new PantryService.CreateRequest(
                    parseId(request.get("productId").textValue()), request.get("quantity").textValue());
            return ResponseEntity.status(HttpStatus.CREATED).body(pantry.create(user, input));
        } catch (FamilyOperationException exception) {
            HttpStatus status = exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
            return rejected(status, exception.getMessage());
        }
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication, HttpServletRequest httpRequest) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if (!httpRequest.getParameterMap().isEmpty()) {
            return rejected(HttpStatus.BAD_REQUEST, "Parâmetros inválidos.");
        }
        try {
            return ResponseEntity.ok(pantry.list(user));
        } catch (FamilyOperationException exception) {
            return rejected(HttpStatus.CONFLICT, exception.getMessage());
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<PantryDtos.ErrorResponse> malformed() {
        return rejected(HttpStatus.BAD_REQUEST, "Dados de despensa inválidos.");
    }

    private boolean hasFields(JsonNode node, String... fields) {
        if (node == null || !node.isObject() || node.size() != fields.length) {
            return false;
        }
        for (String field : fields) {
            if (!node.has(field)) {
                return false;
            }
        }
        return true;
    }

    private UUID parseId(String value) {
        try {
            UUID id = UUID.fromString(value);
            if (!id.toString().equalsIgnoreCase(value)) {
                throw new IllegalArgumentException("Invalid UUID");
            }
            return id;
        } catch (IllegalArgumentException exception) {
            throw new FamilyOperationException("Dados de despensa inválidos.", false);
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

    private ResponseEntity<PantryDtos.ErrorResponse> rejected(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(new PantryDtos.ErrorResponse(message));
    }
}
