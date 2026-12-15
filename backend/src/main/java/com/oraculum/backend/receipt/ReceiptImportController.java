package com.oraculum.backend.receipt;

import com.oraculum.backend.i18n.Messages;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.oraculum.backend.family.FamilyOperationException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/receipt-imports")
public class ReceiptImportController {
    public record ErrorResponse(String error, String code) {
        public ErrorResponse {
            error = Messages.text(error);
        }
    }

    private final ReceiptImportService imports;

    public ReceiptImportController(ReceiptImportService imports) {
        this.imports = imports;
    }

    @PostMapping
    public ResponseEntity<?> draft(Authentication authentication, HttpServletRequest httpRequest,
                                   @RequestBody(required = false) JsonNode request) {
        UUID user = authenticatedUserId(authentication);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!httpRequest.getParameterMap().isEmpty() || request == null || !request.isObject() || request.size() != 1
                || !request.has("qrCode") || !request.get("qrCode").isTextual()) {
            return invalid();
        }
        try {
            return ResponseEntity.ok(imports.draft(user, request.get("qrCode").textValue()));
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                    .body(new ErrorResponse(exception.getMessage(), "MUTATION_REJECTED"));
        } catch (ReceiptExceptions.Unsupported exception) {
            return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                    .body(new ErrorResponse("receipt.unsupported", "RECEIPT_UNSUPPORTED"));
        } catch (ReceiptExceptions.LookupFailed exception) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(new ErrorResponse("receipt.lookup_failed", "RECEIPT_LOOKUP_FAILED"));
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> malformed() {
        return invalid();
    }

    private static ResponseEntity<ErrorResponse> invalid() {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new ErrorResponse("request.invalid_data", "INVALID_REQUEST"));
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
