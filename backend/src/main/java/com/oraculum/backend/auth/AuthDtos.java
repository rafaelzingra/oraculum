package com.oraculum.backend.auth;

import com.oraculum.backend.i18n.Messages;

public final class AuthDtos {
    private AuthDtos() {
    }

    public record AuthRequest(String email, String password) {
    }

    public record AuthResponse(String id, String email, String language,
            @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL) Boolean admin) {
        public AuthResponse(String id, String email, String language) {
            this(id, email, language, null);
        }
    }

    public record LanguageRequest(String language) {
    }

    public record ErrorResponse(String error) {
        public ErrorResponse {
            error = Messages.text(error);
        }
    }
}
