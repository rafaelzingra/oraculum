package com.oraculum.backend.productphoto;

import com.oraculum.backend.i18n.Messages;
import java.time.Duration;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.product.CatalogException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProductPhotoController {
    public record ErrorResponse(String error, String code) {
        public ErrorResponse {
            error = Messages.text(error);
        }
    }

    public record OptionResponse(String sourceId, String url, String photographer, String photographerUrl,
                                 String sourceUrl) {}

    private final ProductPhotoService photos;

    public ProductPhotoController(ProductPhotoService photos) {
        this.photos = photos;
    }

    @PostMapping("/families/me/product-photos/sync")
    public ResponseEntity<?> sync(Authentication authentication, HttpServletRequest httpRequest) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty()) return invalid();
        try {
            return ResponseEntity.ok(photos.sync(user));
        } catch (FamilyOperationException exception) {
            return family(exception);
        }
    }

    @GetMapping("/families/me/products/{productId}/photo-options")
    public ResponseEntity<?> options(Authentication authentication, HttpServletRequest httpRequest,
                                     @PathVariable String productId) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty()) return invalid();
        try {
            List<OptionResponse> options = photos.options(user, productUuid(productId)).stream()
                    .map(photo -> new OptionResponse(photo.sourceId(), photo.url(), photo.photographer(),
                            photo.photographerUrl(), photo.sourceUrl()))
                    .toList();
            return ResponseEntity.ok(options);
        } catch (CatalogException exception) {
            return exception.response();
        } catch (ProductPhotoService.Unavailable exception) {
            return unavailable();
        } catch (FamilyOperationException exception) {
            return family(exception);
        }
    }

    @PutMapping("/families/me/products/{productId}/photo")
    public ResponseEntity<?> choose(Authentication authentication, HttpServletRequest httpRequest,
                                    @PathVariable String productId, @RequestBody(required = false) JsonNode request) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || request == null || !request.isObject() || request.size() != 4
                || !text(request, "url") || !text(request, "photographer") || !text(request, "photographerUrl")
                || !text(request, "sourceUrl")) {
            return invalid();
        }
        try {
            return ResponseEntity.ok(photos.choose(user, productUuid(productId),
                    new ProductPhotoService.Choice(request.get("url").textValue(),
                            request.get("photographer").textValue(), request.get("photographerUrl").textValue(),
                            request.get("sourceUrl").textValue())));
        } catch (CatalogException exception) {
            return exception.response();
        } catch (ProductPhotoService.InvalidPhoto exception) {
            return invalid();
        } catch (ProductPhotoService.Unavailable exception) {
            return unavailable();
        } catch (FamilyOperationException exception) {
            return family(exception);
        }
    }

    /**
     * Miniatura guardada (o Pixabay proíbe hotlink permanente). O {@code v} da URL muda a cada foto nova, então a
     * resposta pode ficar no cache privado do navegador.
     */
    @GetMapping("/families/me/products/{productId}/photo/image")
    public ResponseEntity<?> image(Authentication authentication, HttpServletRequest httpRequest,
                                   @PathVariable String productId) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().keySet().stream().allMatch("v"::equals)) return invalid();
        try {
            return photos.image(user, productUuid(productId))
                    .<ResponseEntity<?>>map(image -> ResponseEntity.ok()
                            .contentType(MediaType.parseMediaType(image.contentType()))
                            .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePrivate().immutable())
                            .header("X-Content-Type-Options", "nosniff")
                            .body(image.bytes()))
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (CatalogException exception) {
            return exception.response();
        } catch (FamilyOperationException exception) {
            return family(exception);
        }
    }

    @DeleteMapping("/families/me/products/{productId}/photo")
    public ResponseEntity<?> remove(Authentication authentication, HttpServletRequest httpRequest,
                                    @PathVariable String productId) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty()) return invalid();
        try {
            photos.remove(user, productUuid(productId));
            return ResponseEntity.noContent().build();
        } catch (CatalogException exception) {
            return exception.response();
        } catch (FamilyOperationException exception) {
            return family(exception);
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> malformed() {
        return invalid();
    }

    private static boolean text(JsonNode request, String field) {
        return request.has(field) && request.get(field).isTextual();
    }

    private static ResponseEntity<ErrorResponse> unavailable() {
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(new ErrorResponse("photo.unavailable", "PHOTOS_UNAVAILABLE"));
    }

    private static ResponseEntity<ErrorResponse> invalid() {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorResponse("request.invalid_data", "INVALID_REQUEST"));
    }

    private static ResponseEntity<ErrorResponse> family(FamilyOperationException exception) {
        return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                .body(new ErrorResponse(exception.getMessage(), "MUTATION_REJECTED"));
    }

    /** Id que não é UUID é tratado como produto inexistente. */
    private static UUID productUuid(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException exception) {
            throw CatalogException.notFound(ProductPhotoService.NOT_FOUND);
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
}
