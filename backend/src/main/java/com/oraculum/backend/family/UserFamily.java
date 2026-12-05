package com.oraculum.backend.family;

import java.time.OffsetDateTime;
import java.util.UUID;

public record UserFamily(UUID userId, UUID familyId, OffsetDateTime associatedAt) {
}
