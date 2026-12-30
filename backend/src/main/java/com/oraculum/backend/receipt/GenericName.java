package com.oraculum.backend.receipt;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Regra local de nome genérico (Feature 087): grupo de carne, exclusões e limpeza de embalagem. Roda depois da
 * resposta da IA e nunca envia dado a serviço externo.
 */
public final class GenericName {
    public static final String CATEGORY = "meat_seafood";

    static final String CHICKEN = "Frango";
    static final String PORK = "Carne de porco";
    static final String FISH = "Peixe";
    static final String BEEF = "Carne";

    private static final int MAX_NAME = 50;
    private static final Pattern MARKS = Pattern.compile("\\p{M}+");
    private static final Pattern SPLIT = Pattern.compile("[^\\p{L}\\p{N}]+");
    private static final Pattern SPACES = Pattern.compile("[\\s\\u00A0\\u2007\\u202F\\uFEFF]+");
    private static final Pattern DIGIT = Pattern.compile("\\p{N}");
    private static final Pattern PACK_QUANTITY = Pattern.compile(
            "\\d+X\\d.*|\\d+X|X\\d+|C/\\d+|\\d+(UN|UND|UNID)");

    /** Palavras que bastam para ser frango; COXA, ASA e MOELA só contam junto de uma delas. */
    private static final Set<String> CHICKEN_WORDS = Set.of("FRANGO", "GALINHA", "ASINHA", "SOBRECOXA", "SASSAMI");
    private static final Set<String> PORK_WORDS = Set.of("PORCO", "LOMBO", "PERNIL", "BISTECA", "COSTELINHA",
            "PANCETA");
    private static final Set<String> FISH_WORDS = Set.of("PEIXE", "TILAPIA", "SALMAO", "MERLUZA", "PESCADA",
            "CORVINA", "BACALHAU", "TAINHA");
    private static final Set<String> BEEF_WORDS = Set.of("CARNE", "PATINHO", "ACEM", "ALCATRA", "PICANHA",
            "FRALDINHA", "COXAO", "LAGARTO", "MAMINHA", "CONTRAFILE", "MUSCULO", "PALETA", "COSTELA", "CUPIM", "BIFE",
            "MOIDA");
    static final Set<String> EXCLUDED_WORDS = Set.of("CALDO", "TEMPERO", "SABOR", "RACAO", "PETISCO", "SOPA", "MOLHO",
            "EXTRATO", "PATE", "EMPANADO", "ALMONDEGA", "HAMBURGUER", "SALSICHA", "LINGUICA", "LATA", "CONSERVA",
            "SARDINHA", "ATUM", "BACON", "PIZZA", "LASANHA", "PASTEL", "TORTA", "EMPADA", "COXINHA", "SALGADO");
    private static final Set<String> PACKAGING_WORDS = Set.of("PACK", "PACKS", "FARDO", "CAIXA", "CX", "BANDEJA",
            "BDJ", "PACOTE", "PCT", "EMB", "EMBALAGEM", "DISPLAY");
    private static final Set<String> CONNECTORS = Set.of("DE", "DA", "DO", "DAS", "DOS", "COM", "C", "X");
    private static final Set<String> GROUPS = Set.of(NameKey.of(CHICKEN), NameKey.of(PORK), NameKey.of(FISH),
            NameKey.of(BEEF));

    private GenericName() {}

    private static String fold(String text) {
        return MARKS.matcher(Normalizer.normalize(text, Normalizer.Form.NFD)).replaceAll("").toUpperCase(Locale.ROOT);
    }

    private static List<String> words(String text) {
        List<String> words = new ArrayList<>();
        for (String word : SPLIT.split(fold(text))) {
            if (!word.isEmpty()) words.add(word);
        }
        return words;
    }

    private static boolean prefixOrWord(List<String> words, Set<String> exact, String... prefixes) {
        for (String word : words) {
            if (exact.contains(word)) return true;
            for (String prefix : prefixes) {
                if (word.startsWith(prefix)) return true;
            }
        }
        return false;
    }

    public static boolean isExcluded(String description) {
        return prefixOrWord(words(description == null ? "" : description), EXCLUDED_WORDS, "NUGGET");
    }

    /** "Frango", "Carne de porco", "Peixe" ou "Carne"; vazio sem grupo ou com palavra de exclusão. */
    public static Optional<String> group(String description) {
        if (description == null || isExcluded(description)) return Optional.empty();
        List<String> words = words(description);
        if (prefixOrWord(words, CHICKEN_WORDS)) return Optional.of(CHICKEN);
        if (prefixOrWord(words, PORK_WORDS, "SUIN")) return Optional.of(PORK);
        if (prefixOrWord(words, FISH_WORDS)) return Optional.of(FISH);
        if (prefixOrWord(words, BEEF_WORDS, "BOVIN")) return Optional.of(BEEF);
        return Optional.empty();
    }

    private static boolean isPackaging(String token) {
        String key = String.join("", words(token));
        if (PACKAGING_WORDS.contains(key)) return true;
        String upper = fold(token).replaceAll("[^\\p{L}\\p{N}/]", "");
        return PACK_QUANTITY.matcher(upper).matches();
    }

    /** Retira palavras de embalagem e quantidade de embalagem, mantendo medidas simples; pode devolver vazio. */
    public static String stripPackaging(String text) {
        if (text == null) return "";
        List<String> tokens = new ArrayList<>();
        for (String token : SPACES.split(text.strip())) {
            if (!token.isEmpty() && !isPackaging(token)) tokens.add(token);
        }
        while (!tokens.isEmpty() && CONNECTORS.contains(fold(tokens.get(0)))) tokens.remove(0);
        while (!tokens.isEmpty() && CONNECTORS.contains(fold(tokens.get(tokens.size() - 1)))) {
            tokens.remove(tokens.size() - 1);
        }
        List<String> cased = new ArrayList<>();
        for (String token : tokens) {
            cased.add(DIGIT.matcher(token).find() ? token : token.toLowerCase(Locale.forLanguageTag("pt-BR")));
        }
        String name = "";
        for (String word : cased) {
            String next = name.isEmpty() ? word : name + " " + word;
            if (next.codePointCount(0, next.length()) > MAX_NAME) break;
            name = next;
        }
        if (name.isEmpty() && !cased.isEmpty()) {
            String first = cased.get(0);
            name = first.substring(0, first.offsetByCodePoints(0, Math.min(MAX_NAME, first.codePointCount(0,
                    first.length()))));
        }
        if (name.isEmpty()) return "";
        int firstLength = name.offsetByCodePoints(0, 1);
        return name.substring(0, firstLength).toUpperCase(Locale.forLanguageTag("pt-BR")) + name.substring(firstLength);
    }

    /** Nome do grupo ou, sem grupo, a descrição sem embalagem com 2 a 50 caracteres; vazio caso contrário. */
    public static String nameFor(String description) {
        Optional<String> group = group(description);
        if (group.isPresent()) return group.get();
        String name = stripPackaging(description);
        int length = name.codePointCount(0, name.length());
        return length >= 2 && length <= MAX_NAME ? name : "";
    }

    public static boolean isGeneric(String name) {
        return GROUPS.contains(NameKey.of(name));
    }
}
