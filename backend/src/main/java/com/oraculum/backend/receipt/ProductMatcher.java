package com.oraculum.backend.receipt;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

import com.oraculum.backend.product.Product;

/**
 * Liga a descrição do cupom a um produto da família pela semelhança das palavras (Feature 036, Q4 e Q5). Só liga
 * quando exatamente um produto tem todas as suas palavras presentes na descrição.
 */
public final class ProductMatcher {
    private static final Pattern MARKS = Pattern.compile("\\p{M}+");
    private static final Pattern SPLIT = Pattern.compile("[^\\p{L}\\p{N}]+");
    private static final Pattern DIGIT = Pattern.compile("\\p{N}");

    private ProductMatcher() {}

    /** Palavras sem acento, em maiúsculas, sem as que têm dígito ou menos de 3 caracteres. */
    static Set<String> significantWords(String text) {
        String folded = MARKS.matcher(Normalizer.normalize(text, Normalizer.Form.NFD)).replaceAll("")
                .toUpperCase(Locale.ROOT);
        Set<String> words = new LinkedHashSet<>();
        for (String word : SPLIT.split(folded)) {
            if (word.codePointCount(0, word.length()) >= 3 && !DIGIT.matcher(word).find()) words.add(word);
        }
        return words;
    }

    static boolean wordMatches(String name, String description) {
        if (description.equals(name)) return true;
        if (description.length() >= 3 && name.startsWith(description)) return true;
        return name.length() >= 3 && description.startsWith(name) && description.length() - name.length() <= 2;
    }

    public static Optional<Product> match(String description, List<Product> products) {
        Set<String> descriptionWords = significantWords(description);
        boolean excluded = GenericName.isExcluded(description);
        List<Product> candidates = new ArrayList<>();
        for (Product product : products) {
            if (excluded && GenericName.isGeneric(product.name())) continue;
            Set<String> nameWords = significantWords(product.name());
            if (nameWords.isEmpty()) continue;
            boolean all = nameWords.stream().allMatch(
                    name -> descriptionWords.stream().anyMatch(word -> wordMatches(name, word)));
            if (all) candidates.add(product);
        }
        return candidates.size() == 1 ? Optional.of(candidates.get(0)) : Optional.empty();
    }
}
