package com.oraculum.backend.store;

import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.product.CatalogException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/stores")
public class StoreController {
    private final StoreService stores;

    public StoreController(StoreService stores) {
        this.stores = stores;
    }

    @PostMapping
    public ResponseEntity<?> create(Authentication authentication, HttpServletRequest httpRequest,
                                    @RequestBody(required = false) JsonNode request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || request == null || !request.isObject()
                || request.size() != 1 || !request.has("name") || !request.get("name").isTextual()) {
            return rejected(HttpStatus.BAD_REQUEST, "Dados de estabelecimento inválidos.");
        }
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(response(stores.create(userId, request.get("name").textValue())));
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    @PutMapping("/{storeId}")
    public ResponseEntity<?> update(Authentication authentication, HttpServletRequest httpRequest,
                                    @PathVariable String storeId, @RequestBody(required = false) JsonNode request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || request == null || !request.isObject()
                || request.size() != 1 || !request.has("name") || !request.get("name").isTextual()) {
            return rejected(HttpStatus.BAD_REQUEST, "Dados de estabelecimento inválidos.");
        }
        try {
            return ResponseEntity.ok(response(stores.update(userId, storeUuid(storeId), request.get("name").textValue())));
        } catch (CatalogException exception) {
            return exception.response();
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    @DeleteMapping("/{storeId}")
    public ResponseEntity<?> delete(Authentication authentication, HttpServletRequest httpRequest,
                                    @PathVariable String storeId, @RequestBody(required = false) String body) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || (body != null && !body.isBlank())) {
            return rejected(HttpStatus.BAD_REQUEST, "Requisição inválida.");
        }
        try {
            stores.delete(userId, storeUuid(storeId));
            return ResponseEntity.noContent().build();
        } catch (CatalogException exception) {
            return exception.response();
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication, HttpServletRequest httpRequest) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty()) {
            return rejected(HttpStatus.BAD_REQUEST, "Parâmetros de estabelecimento inválidos.");
        }
        try {
            return ResponseEntity.ok(stores.list(userId).stream().map(this::response).toList());
        } catch (FamilyOperationException exception) {
            return rejected(HttpStatus.CONFLICT, exception.getMessage());
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<StoreDtos.ErrorResponse> malformedRequest() {
        return rejected(HttpStatus.BAD_REQUEST, "Dados de estabelecimento inválidos.");
    }

    private ResponseEntity<StoreDtos.ErrorResponse> rejected(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(new StoreDtos.ErrorResponse(message));
    }

    /** Id que não é UUID é tratado como estabelecimento inexistente (Solutions, Item inexistente). */
    static UUID storeUuid(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException exception) {
            throw CatalogException.notFound(StoreService.NOT_FOUND);
        }
    }

    private UUID authenticatedUserId(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) return null;
        try {
            return UUID.fromString(authentication.getPrincipal().toString());
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

    private StoreDtos.StoreResponse response(Store store) {
        return new StoreDtos.StoreResponse(store.id().toString(), store.name());
    }
}
