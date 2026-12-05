package com.oraculum.backend.federated;

import java.time.OffsetDateTime;
import java.util.UUID;

public record FederatedIdentity(UUID id, String provider, String providerSubject, UUID accountId,
                                OffsetDateTime createdAt) {
}
