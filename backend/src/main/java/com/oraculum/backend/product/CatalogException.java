package com.oraculum.backend.product;

import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

/** Recusas da edição e da exclusão de produto e mercado (Feature 019, Solutions, Contrato da API). */
public class CatalogException extends RuntimeException {
    private final HttpStatus status;
    private final String code;
    private final Map<String, Object> usage;

    public CatalogException(HttpStatus status, String code, String message, Map<String, Object> usage) {
        super(message);
        this.status = status;
        this.code = code;
        this.usage = usage;
    }

    /** Inexistente, de outra família ou com id inválido: sempre a mesma resposta (FR-009). */
    public static CatalogException notFound(String message) {
        return new CatalogException(HttpStatus.NOT_FOUND, "NOT_FOUND", message, null);
    }

    public ResponseEntity<Body> response() {
        return ResponseEntity.status(status).body(new Body(getMessage(), code, usage));
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Body(String error, String code, Map<String, Object> usage) {
    }
}
