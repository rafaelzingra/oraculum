package com.oraculum.backend.shoppinglist;

import java.time.Instant;
import java.util.UUID;

import com.oraculum.backend.product.PhotoView;

public record ShoppingListItem(
        UUID id,
        UUID familyId,
        UUID productId,
        String name,
        String category,
        String unit,
        ShoppingListStatus status,
        boolean fixed,
        PhotoView photo,
        Instant addedAt,
        UUID addedBy,
        String addedByEmail) {
    public ShoppingListItem(UUID id, UUID familyId, UUID productId, String name, String category, String unit,
                            ShoppingListStatus status, boolean fixed, PhotoView photo) {
        this(id, familyId, productId, name, category, unit, status, fixed, photo, null, null, null);
    }

    public ShoppingListItem(UUID id, UUID familyId, UUID productId, String name, String category, String unit,
                            ShoppingListStatus status, boolean fixed) {
        this(id, familyId, productId, name, category, unit, status, fixed, PhotoView.NONE);
    }
}
