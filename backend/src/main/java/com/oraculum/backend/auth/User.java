package com.oraculum.backend.auth;

import java.time.OffsetDateTime;
import java.util.UUID;

public record User(UUID id, String email, String passwordHash, OffsetDateTime createdAt, String language) {
    public User(UUID id, String email, String passwordHash, OffsetDateTime createdAt) {
        this(id, email, passwordHash, createdAt, "pt");
    }
}
