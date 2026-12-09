package com.oraculum.backend.purchase;

import java.util.ArrayList;
import java.util.List;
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
@RequestMapping("/families/me/purchases")
public class PurchaseController {
    private final PurchaseService purchases;

    public PurchaseController(PurchaseService purchases) {
        this.purchases = purchases;
    }

    @PostMapping
    public ResponseEntity<?> create(Authentication authentication, HttpServletRequest httpRequest,
                                    @RequestBody(required = false) JsonNode request) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            if (!httpRequest.getParameterMap().isEmpty() || !hasFields(request, "date", "storeId", "items")
                    || !request.get("date").isTextual() || !request.get("storeId").isTextual()
                    || !request.get("items").isArray()) {
                return rejected(HttpStatus.BAD_REQUEST, "Dados de compra inválidos.");
            }
            List<PurchaseService.ItemRequest> items = new ArrayList<>();
            for (JsonNode item : request.get("items")) {
                if (!hasFields(item, "productId", "quantity", "unitPrice") || !item.get("productId").isTextual()
                        || !item.get("quantity").isTextual() || !item.get("unitPrice").isTextual()) {
                    return rejected(HttpStatus.BAD_REQUEST, "Dados de compra inválidos.");
                }
                items.add(new PurchaseService.ItemRequest(parseId(item.get("productId").textValue()),
                        item.get("quantity").textValue(), item.get("unitPrice").textValue()));
            }
            var input = new PurchaseService.CreateRequest(request.get("date").textValue(),
                    parseId(request.get("storeId").textValue()), items);
            return ResponseEntity.status(HttpStatus.CREATED).body(purchases.create(user, input));
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication, HttpServletRequest httpRequest) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty()) return rejected(HttpStatus.BAD_REQUEST, "Parâmetros inválidos.");
        try {
            return ResponseEntity.ok(purchases.list(user));
        } catch (FamilyOperationException exception) {
            return rejected(HttpStatus.CONFLICT, exception.getMessage());
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<PurchaseDtos.ErrorResponse> malformed() {
        return rejected(HttpStatus.BAD_REQUEST, "Dados de compra inválidos.");
    }

    private boolean hasFields(JsonNode node, String... fields) {
        if (node == null || !node.isObject() || node.size() != fields.length) return false;
        for (String field : fields) {
            if (!node.has(field)) return false;
        }
        return true;
    }

    private UUID parseId(String value) {
        try {
            UUID id = UUID.fromString(value);
            if (!id.toString().equalsIgnoreCase(value)) throw new IllegalArgumentException("Invalid UUID");
            return id;
        } catch (IllegalArgumentException exception) {
            throw new FamilyOperationException("Dados de compra inválidos.", false);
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

    private ResponseEntity<PurchaseDtos.ErrorResponse> rejected(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(new PurchaseDtos.ErrorResponse(message));
    }
}
