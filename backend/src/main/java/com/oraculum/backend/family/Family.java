package com.oraculum.backend.family;

import java.time.OffsetDateTime;
import java.util.UUID;

public record Family(UUID id, String name, OffsetDateTime createdAt) {
}
