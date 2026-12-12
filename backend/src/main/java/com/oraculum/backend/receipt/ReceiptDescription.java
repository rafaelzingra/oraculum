package com.oraculum.backend.receipt;

import java.util.Locale;
import java.util.regex.Pattern;

/** Normalização da descrição do cupom usada na associação com produtos (Solutions, Persistência). */
public final class ReceiptDescription {
    public static final int MAX_LENGTH = 120;
    private static final Pattern SPACES = Pattern.compile("[\\s\\u00A0\\u2007\\u202F\\uFEFF]+",
            Pattern.UNICODE_CHARACTER_CLASS);

    private ReceiptDescription() {}

    public static String normalize(String value) {
        if (value == null) return "";
        return SPACES.matcher(value).replaceAll(" ").strip().toUpperCase(Locale.ROOT);
    }

    public static boolean isValidNormalized(String normalized) {
        int length = normalized.codePointCount(0, normalized.length());
        return length >= 1 && length <= MAX_LENGTH;
    }
}
