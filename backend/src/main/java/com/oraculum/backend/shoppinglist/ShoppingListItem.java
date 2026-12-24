package com.oraculum.backend.shoppinglist;

import java.time.Instant;
import java.util.UUID;

public record ShoppingListItem(
        UUID id,
        UUID familyId,
        UUID productId,
        String name,
        String category,
        String unit,
        ShoppingListStatus status,
        boolean fixed,
        Instant addedAt,
        UUID addedBy,
        String addedByEmail) {
    public ShoppingListItem(UUID id, UUID familyId, UUID productId, String name, String category, String unit,
                            ShoppingListStatus status, boolean fixed) {
        this(id, familyId, productId, name, category, unit, status, fixed, null, null, null);
    }
}
