package com.oraculum.backend.product;

import java.util.UUID;

public record Product(UUID id, UUID familyId, String name, String category, String unit, boolean provisional) {
    public Product(UUID id, UUID familyId, String name, String category, String unit) {
        this(id, familyId, name, category, unit, false);
    }
}
