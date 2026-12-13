package com.oraculum.backend.receipt;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/** Chave de comparação de nomes de produto: sem acentos, minúsculas e espaços unidos (Feature 036, Q6). */
public final class NameKey {
    private static final Pattern MARKS = Pattern.compile("\\p{M}+");
    private static final Pattern SPACES = Pattern.compile("[\\s\\u00A0\\u2007\\u202F\\uFEFF]+",
            Pattern.UNICODE_CHARACTER_CLASS);

    private NameKey() {}

    public static String of(String name) {
        if (name == null) return "";
        String decomposed = MARKS.matcher(Normalizer.normalize(name, Normalizer.Form.NFD)).replaceAll("");
        return SPACES.matcher(decomposed).replaceAll(" ").strip().toLowerCase(Locale.ROOT);
    }
}
