package com.oraculum.backend.member;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record FamilyMember(UUID id, UUID familyId, String name, boolean responsible,
                           boolean primary, OffsetDateTime createdAt, LocalDate birthDate,
                           Gender gender) {
}
