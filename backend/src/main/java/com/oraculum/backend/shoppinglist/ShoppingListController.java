package com.oraculum.backend.shoppinglist;

import java.util.UUID;

import tools.jackson.databind.JsonNode;
import com.oraculum.backend.family.FamilyOperationException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/shopping-list")
public class ShoppingListController {
    private static final String CYCLE_HEADER = "X-Shopping-Cycle";
    private final ShoppingListService shoppingList;

    public ShoppingListController(ShoppingListService shoppingList) {
        this.shoppingList = shoppingList;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication, HttpServletRequest request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!request.getParameterMap().isEmpty()) return rejected(HttpStatus.BAD_REQUEST, "request.invalid_params");
        try {
            ShoppingListService.ListResult result = shoppingList.listWithCycle(userId);
            return ResponseEntity.ok().header(CYCLE_HEADER, Long.toString(result.cycle()))
                    .body(result.items().stream().map(item -> response(item, userId)).toList());
        } catch (FamilyOperationException exception) {
            return rejected(status(exception), exception.getMessage());
        }
    }

    @PostMapping("/items")
    public ResponseEntity<?> add(Authentication authentication, HttpServletRequest request,
                                 @RequestBody(required = false) JsonNode body) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        UUID productId = productId(request, body);
        if (productId == null) return rejected(HttpStatus.BAD_REQUEST, "shopping.invalid_item");
        try {
            ShoppingListService.AddResult result = shoppingList.add(userId, productId);
            return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK)
                    .body(response(result.item(), userId));
        } catch (FamilyOperationException exception) {
            return rejected(status(exception), exception.getMessage());
        }
    }

    @PatchMapping("/items/{itemId}/status")
    public ResponseEntity<?> updateStatus(Authentication authentication, HttpServletRequest request,
                                          @PathVariable String itemId,
                                          @RequestBody(required = false) JsonNode body) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        UUID parsedItemId = parseUuid(itemId);
        ShoppingListStatus parsedStatus = statusFrom(request, body);
        String cycleHeader = request.getHeader(CYCLE_HEADER);
        Long cycle = null;
        if (cycleHeader != null) {
            try {
                cycle = Long.parseLong(cycleHeader.trim());
            } catch (NumberFormatException exception) {
                return rejected(HttpStatus.BAD_REQUEST, "shopping.invalid_status");
            }
        }
        if (parsedItemId == null || parsedStatus == null) {
            return rejected(HttpStatus.BAD_REQUEST, "shopping.invalid_status");
        }
        try {
            return ResponseEntity.ok(response(
                    shoppingList.updateStatus(userId, parsedItemId, parsedStatus, cycle), userId));
        } catch (FamilyOperationException exception) {
            return rejected(status(exception), exception.getMessage());
        }
    }

    @PatchMapping("/items/{itemId}/fixed")
    public ResponseEntity<?> updateFixed(Authentication authentication, HttpServletRequest request,
                                         @PathVariable String itemId,
                                         @RequestBody(required = false) JsonNode body) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        UUID parsedItemId = parseUuid(itemId);
        boolean valid = request.getParameterMap().isEmpty() && body != null && body.isObject()
                && body.size() == 1 && body.has("fixed") && body.get("fixed").isBoolean();
        if (parsedItemId == null || !valid) {
            return rejected(HttpStatus.BAD_REQUEST, "shopping.invalid_fixed");
        }
        try {
            return ResponseEntity.ok(response(
                    shoppingList.updateFixed(userId, parsedItemId, body.get("fixed").booleanValue()), userId));
        } catch (FamilyOperationException exception) {
            return rejected(status(exception), exception.getMessage());
        }
    }

    /** Finaliza a compra sem registrá-la (Grill Q1): mesmo ciclo da criação de compra; devolve a lista resultante. */
    @PostMapping("/finish")
    public ResponseEntity<?> finish(Authentication authentication, HttpServletRequest request,
                                    @RequestBody(required = false) JsonNode body) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!request.getParameterMap().isEmpty() || body != null) {
            return rejected(HttpStatus.BAD_REQUEST, "shopping.finish_no_data");
        }
        try {
            return ResponseEntity.ok(shoppingList.finish(userId).stream().map(item -> response(item, userId)).toList());
        } catch (FamilyOperationException exception) {
            return rejected(status(exception), exception.getMessage());
        }
    }

    @DeleteMapping("/items/{itemId}")
    public ResponseEntity<?> remove(Authentication authentication, HttpServletRequest request,
                                    @PathVariable String itemId) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        UUID parsedItemId = parseUuid(itemId);
        if (parsedItemId == null || !request.getParameterMap().isEmpty()) {
            return rejected(HttpStatus.BAD_REQUEST, "shopping.invalid_item_id");
        }
        try {
            shoppingList.remove(userId, parsedItemId);
            return ResponseEntity.ok(new ShoppingListDtos.DeleteResponse(parsedItemId.toString(), true));
        } catch (FamilyOperationException exception) {
            return rejected(status(exception), exception.getMessage());
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ShoppingListDtos.ErrorResponse> malformedRequest() {
        return rejected(HttpStatus.BAD_REQUEST, "shopping.invalid_list");
    }

    private UUID productId(HttpServletRequest request, JsonNode body) {
        if (!request.getParameterMap().isEmpty() || body == null || !body.isObject()
                || body.size() != 1 || !body.has("productId") || !body.get("productId").isString()) {
            return null;
        }
        return parseUuid(body.get("productId").stringValue());
    }

    private ShoppingListStatus statusFrom(HttpServletRequest request, JsonNode body) {
        if (!request.getParameterMap().isEmpty() || body == null || !body.isObject()
                || body.size() != 1 || !body.has("status") || !body.get("status").isString()) {
            return null;
        }
        return ShoppingListStatus.fromValue(body.get("status").stringValue()).orElse(null);
    }

    private UUID parseUuid(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

    private UUID authenticatedUserId(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) return null;
        return parseUuid(authentication.getPrincipal().toString());
    }

    private HttpStatus status(FamilyOperationException exception) {
        return exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
    }

    private ResponseEntity<ShoppingListDtos.ErrorResponse> rejected(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(new ShoppingListDtos.ErrorResponse(message));
    }

    private ShoppingListDtos.ItemResponse response(ShoppingListItem item, UUID userId) {
        return new ShoppingListDtos.ItemResponse(item.id().toString(), item.productId().toString(),
                item.name(), item.category(), item.unit(), item.status().value(), item.fixed(),
                item.addedAt() == null ? null : item.addedAt().toString(),
                item.addedBy() != null && item.addedBy().equals(userId), item.addedByEmail());
    }
}
