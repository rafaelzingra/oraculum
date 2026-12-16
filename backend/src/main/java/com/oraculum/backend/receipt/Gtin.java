package com.oraculum.backend.receipt;

import java.util.Optional;

/** GTIN válido (GS1) normalizado em 14 dígitos (Feature 036, Q3). */
public final class Gtin {
    private Gtin() {}

    public static Optional<String> normalize(String raw) {
        if (raw == null) return Optional.empty();
        String value = raw.strip();
        int length = value.length();
        if (length != 8 && length != 12 && length != 13 && length != 14) return Optional.empty();
        int sum = 0;
        for (int i = 0; i < length; i++) {
            char c = value.charAt(i);
            if (c < '0' || c > '9') return Optional.empty();
        }
        for (int i = length - 2, weight = 3; i >= 0; i--, weight = 4 - weight) {
            sum += (value.charAt(i) - '0') * weight;
        }
        if ((10 - sum % 10) % 10 != value.charAt(length - 1) - '0') return Optional.empty();
        if (value.chars().allMatch(c -> c == '0')) return Optional.empty();
        if ((length == 8 || length == 13) && value.charAt(0) == '2') return Optional.empty();
        return Optional.of("0".repeat(14 - length) + value);
    }
}
