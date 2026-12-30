package com.oraculum.backend.product;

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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/products")
public class ProductController {
    private final ProductService products;

    public ProductController(ProductService products) {
        this.products = products;
    }

    @PostMapping
    public ResponseEntity<?> create(Authentication authentication, HttpServletRequest httpRequest,
                                    @RequestBody(required = false) JsonNode request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || request == null || !request.isObject()
                || request.size() != 3 || !request.has("name") || !request.get("name").isString()
                || !request.has("category") || !request.get("category").isString()
                || !request.has("unit") || !request.get("unit").isString()) {
            return rejected(HttpStatus.BAD_REQUEST, "product.invalid");
        }
        try {
            Product product = products.create(userId, request.get("name").stringValue(),
                    request.get("category").stringValue(), request.get("unit").stringValue());
            return ResponseEntity.status(HttpStatus.CREATED).body(response(product));
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST,
                    exception.getMessage());
        }
    }

    @PostMapping("/quick")
    public ResponseEntity<?> quick(Authentication authentication, HttpServletRequest httpRequest,
                                   @RequestBody(required = false) JsonNode request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || !optionalStrings(request, "name", "category")
                || !request.has("name")) {
            return rejected(HttpStatus.BAD_REQUEST, "product.invalid");
        }
        try {
            var result = products.quick(userId, request.get("name").stringValue(),
                    request.has("category") ? request.get("category").stringValue() : null);
            return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK)
                    .body(response(result.product()));
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST,
                    exception.getMessage());
        }
    }

    @PostMapping("/{productId}/suggest-category")
    public ResponseEntity<?> suggestCategory(Authentication authentication, HttpServletRequest httpRequest,
                                             @PathVariable String productId) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty()) return rejected(HttpStatus.BAD_REQUEST, "product.invalid");
        try {
            return ResponseEntity.ok(response(products.suggestCategory(userId, productUuid(productId))));
        } catch (CatalogException exception) {
            return exception.response();
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST,
                    exception.getMessage());
        }
    }

    @PostMapping("/{productId}/complete")
    public ResponseEntity<?> complete(Authentication authentication, HttpServletRequest httpRequest,
                                      @PathVariable String productId, @RequestBody(required = false) JsonNode request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || !optionalStrings(request, "unit", "category")) {
            return rejected(HttpStatus.BAD_REQUEST, "product.invalid");
        }
        try {
            Product product = products.complete(userId, productUuid(productId),
                    request.has("unit") ? request.get("unit").stringValue() : null,
                    request.has("category") ? request.get("category").stringValue() : null);
            return ResponseEntity.ok(response(product));
        } catch (CatalogException exception) {
            return exception.response();
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST,
                    exception.getMessage());
        }
    }

    /** Objeto só com as chaves permitidas e, se presentes, todas texto. */
    private static boolean optionalStrings(JsonNode request, String... keys) {
        if (request == null || !request.isObject()) return false;
        int known = 0;
        for (String key : keys) {
            if (!request.has(key)) continue;
            if (!request.get(key).isString()) return false;
            known++;
        }
        return known == request.size();
    }

    @PutMapping("/{productId}")
    public ResponseEntity<?> update(Authentication authentication, HttpServletRequest httpRequest,
                                    @PathVariable String productId, @RequestBody(required = false) JsonNode request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || request == null || !request.isObject()
                || request.size() != 3 || !request.has("name") || !request.get("name").isString()
                || !request.has("category") || !request.get("category").isString()
                || !request.has("unit") || !request.get("unit").isString()) {
            return rejected(HttpStatus.BAD_REQUEST, "product.invalid");
        }
        try {
            Product product = products.update(userId, productUuid(productId), request.get("name").stringValue(),
                    request.get("category").stringValue(), request.get("unit").stringValue());
            return ResponseEntity.ok(response(product));
        } catch (CatalogException exception) {
            return exception.response();
        } catch (FamilyOperationException exception) {
            return rejected(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST,
                    exception.getMessage());
        }
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<?> delete(Authentication authentication, HttpServletRequest httpRequest,
                                    @PathVariable String productId, @RequestBody(required = false) String body) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || (body != null && !body.isBlank())) {
            return rejected(HttpStatus.BAD_REQUEST, "request.invalid");
        }
        try {
            products.delete(userId, productUuid(productId));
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
            return rejected(HttpStatus.BAD_REQUEST, "product.invalid_params");
        }
        try {
            return ResponseEntity.ok(products.list(userId).stream().map(this::response).toList());
        } catch (FamilyOperationException exception) {
            return rejected(HttpStatus.CONFLICT, exception.getMessage());
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProductDtos.ErrorResponse> malformedRequest() {
        return rejected(HttpStatus.BAD_REQUEST, "product.invalid");
    }

    private ResponseEntity<ProductDtos.ErrorResponse> rejected(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(new ProductDtos.ErrorResponse(message));
    }

    /** Id que não é UUID é tratado como produto inexistente (Solutions, Item inexistente). */
    static UUID productUuid(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException exception) {
            throw CatalogException.notFound(ProductService.NOT_FOUND);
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

    private ProductDtos.ProductResponse response(Product product) {
        return new ProductDtos.ProductResponse(product.id().toString(), product.name(), product.category(),
                product.unit(), product.provisional());
    }
}
