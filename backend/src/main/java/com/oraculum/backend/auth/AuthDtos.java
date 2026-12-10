package com.oraculum.backend.auth;

public final class AuthDtos {
    private AuthDtos() {
    }

    public record AuthRequest(String email, String password) {
    }

    public record AuthResponse(String id, String email) {
    }

    public record ErrorResponse(String error) {
    }
}
