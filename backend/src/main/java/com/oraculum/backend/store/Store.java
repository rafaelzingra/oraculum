package com.oraculum.backend.store;

import java.util.UUID;

public record Store(UUID id, UUID familyId, String name) {
}
