package com.oraculum.backend.auth;

import com.oraculum.backend.i18n.Messages;

public final class AuthDtos {
    private AuthDtos() {
    }

    public record AuthRequest(String email, String password) {
    }

    public record AuthResponse(String id, String email, String language) {
    }

    public record LanguageRequest(String language) {
    }

    public record ErrorResponse(String error) {
        public ErrorResponse {
            error = Messages.text(error);
        }
    }
}
