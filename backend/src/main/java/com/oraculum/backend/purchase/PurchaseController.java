package com.oraculum.backend.purchase;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import tools.jackson.databind.JsonNode;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.product.CatalogException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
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
            if (!httpRequest.getParameterMap().isEmpty()
                    || !hasOnly(request, Set.of("date", "items"), Set.of("storeId", "newStore", "newProducts", "accessKey", "receiptTotal"))
                    || !request.get("date").isString() || !request.get("items").isArray()
                    || !optionalText(request, "storeId") || !optionalText(request, "accessKey") || !optionalText(request, "receiptTotal")) {
                return rejected(HttpStatus.BAD_REQUEST, "purchase.invalid");
            }
            String newStoreName = null;
            if (request.has("newStore")) {
                JsonNode store = request.get("newStore");
                if (!hasOnly(store, Set.of("name"), Set.of()) || !store.get("name").isString()) {
                    return rejected(HttpStatus.BAD_REQUEST, "purchase.invalid");
                }
                newStoreName = store.get("name").stringValue();
            }
            List<PurchaseService.NewProduct> newProducts = new ArrayList<>();
            if (request.has("newProducts")) {
                if (!request.get("newProducts").isArray()) return rejected(HttpStatus.BAD_REQUEST, "purchase.invalid");
                for (JsonNode product : request.get("newProducts")) {
                    if (!hasOnly(product, Set.of("key", "name", "category", "unit"), Set.of())
                            || !allText(product, "key", "name", "category", "unit")) {
                        return rejected(HttpStatus.BAD_REQUEST, "purchase.invalid");
                    }
                    newProducts.add(new PurchaseService.NewProduct(product.get("key").stringValue(),
                            product.get("name").stringValue(), product.get("category").stringValue(),
                            product.get("unit").stringValue()));
                }
            }
            List<PurchaseService.ItemRequest> items = new ArrayList<>();
            for (JsonNode item : request.get("items")) {
                if (!hasOnly(item, Set.of("quantity", "unitPrice"), Set.of("productId", "newProductKey", "receiptDescription", "receiptGtin"))
                        || !allText(item, "quantity", "unitPrice") || !optionalText(item, "productId")
                        || !optionalText(item, "newProductKey") || !optionalText(item, "receiptDescription")
                        || !optionalText(item, "receiptGtin")) {
                    return rejected(HttpStatus.BAD_REQUEST, "purchase.invalid");
                }
                items.add(new PurchaseService.ItemRequest(
                        item.has("productId") ? parseId(item.get("productId").stringValue()) : null,
                        text(item, "newProductKey"), item.get("quantity").stringValue(), item.get("unitPrice").stringValue(),
                        text(item, "receiptDescription"), text(item, "receiptGtin")));
            }
            var input = new PurchaseService.CreateRequest(request.get("date").stringValue(),
                    request.has("storeId") ? parseId(request.get("storeId").stringValue()) : null, newStoreName,
                    newProducts, items, text(request, "accessKey"), text(request, "receiptTotal"));
            return ResponseEntity.status(HttpStatus.CREATED).body(purchases.create(user, input));
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(Authentication authentication, HttpServletRequest httpRequest,
                                    @PathVariable String id, @RequestBody(required = false) JsonNode request) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            if (!httpRequest.getParameterMap().isEmpty()
                    || !hasOnly(request, Set.of("date", "storeId", "items"), Set.of())
                    || !allText(request, "date", "storeId") || !request.get("items").isArray()) {
                return rejected(HttpStatus.BAD_REQUEST, "purchase.invalid");
            }
            List<PurchaseService.ItemRequest> items = new ArrayList<>();
            for (JsonNode item : request.get("items")) {
                if (!hasOnly(item, Set.of("productId", "quantity", "unitPrice"), Set.of())
                        || !allText(item, "productId", "quantity", "unitPrice")) {
                    return rejected(HttpStatus.BAD_REQUEST, "purchase.invalid");
                }
                items.add(new PurchaseService.ItemRequest(parseId(item.get("productId").stringValue()),
                        item.get("quantity").stringValue(), item.get("unitPrice").stringValue()));
            }
            var input = new PurchaseService.UpdateRequest(request.get("date").stringValue(),
                    parseId(request.get("storeId").stringValue()), items);
            return ResponseEntity.ok(purchases.update(user, purchaseUuid(id), input));
        } catch (CatalogException exception) {
            return exception.response();
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    @PutMapping("/by-access-key/{accessKey}/receipt-total")
    public ResponseEntity<?> completeReceiptTotal(Authentication authentication, HttpServletRequest httpRequest,
                                                  @PathVariable String accessKey,
                                                  @RequestBody(required = false) JsonNode request) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            if (!httpRequest.getParameterMap().isEmpty() || !hasOnly(request, Set.of("receiptTotal"), Set.of())
                    || !allText(request, "receiptTotal")) {
                return rejected(HttpStatus.BAD_REQUEST, "purchase.invalid");
            }
            return ResponseEntity.ok(purchases.completeReceiptTotal(user, accessKey,
                    request.get("receiptTotal").stringValue()));
        } catch (CatalogException exception) {
            return exception.response();
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(Authentication authentication, HttpServletRequest httpRequest,
                                    @PathVariable String id, @RequestBody(required = false) String body) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || (body != null && !body.isBlank())) {
            return rejected(HttpStatus.BAD_REQUEST, "request.invalid");
        }
        try {
            purchases.delete(user, purchaseUuid(id));
            return ResponseEntity.noContent().build();
        } catch (CatalogException exception) {
            return exception.response();
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    /** Id que não é UUID canônico é tratado como compra inexistente. */
    private static UUID purchaseUuid(String value) {
        try {
            UUID id = UUID.fromString(value);
            if (!id.toString().equalsIgnoreCase(value)) throw new IllegalArgumentException("Invalid UUID");
            return id;
        } catch (IllegalArgumentException exception) {
            throw CatalogException.notFound(PurchaseService.NOT_FOUND);
        }
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication, HttpServletRequest httpRequest) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty()) return rejected(HttpStatus.BAD_REQUEST, "request.invalid_params");
        try {
            return ResponseEntity.ok(purchases.list(user));
        } catch (FamilyOperationException exception) {
            return rejected(HttpStatus.CONFLICT, exception.getMessage());
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<PurchaseDtos.ErrorResponse> malformed() {
        return rejected(HttpStatus.BAD_REQUEST, "purchase.invalid");
    }

    /** Exige todos os campos obrigatórios e recusa qualquer campo fora das duas listas. */
    private boolean hasOnly(JsonNode node, Set<String> required, Set<String> optional) {
        if (node == null || !node.isObject()) return false;
        for (String field : required) {
            if (!node.has(field)) return false;
        }
        for (String name : node.propertyNames()) {
            if (!required.contains(name) && !optional.contains(name)) return false;
        }
        return true;
    }

    private boolean optionalText(JsonNode node, String field) {
        return !node.has(field) || node.get(field).isString();
    }

    private boolean allText(JsonNode node, String... fields) {
        for (String field : fields) {
            if (!node.get(field).isString()) return false;
        }
        return true;
    }

    private String text(JsonNode node, String field) {
        return node.has(field) ? node.get(field).stringValue() : null;
    }

    private UUID parseId(String value) {
        try {
            UUID id = UUID.fromString(value);
            if (!id.toString().equalsIgnoreCase(value)) throw new IllegalArgumentException("Invalid UUID");
            return id;
        } catch (IllegalArgumentException exception) {
            throw new FamilyOperationException("purchase.invalid", false);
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
