package com.oraculum.backend.shoppinglist;

import java.util.UUID;

public record ShoppingListItem(
        UUID id,
        UUID familyId,
        UUID productId,
        String name,
        String category,
        String unit,
        ShoppingListStatus status,
        boolean fixed) {
}
