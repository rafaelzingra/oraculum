package com.oraculum.backend.shoppinglist;

import java.util.Arrays;
import java.util.Optional;

public enum ShoppingListStatus {
    NECESSARY("necessary"),
    COMPLETED("completed");

    private final String value;

    ShoppingListStatus(String value) {
        this.value = value;
    }

    public String value() {
        return value;
    }

    public static Optional<ShoppingListStatus> fromValue(String value) {
        return Arrays.stream(values())
                .filter(status -> status.value.equals(value))
                .findFirst();
    }
}
