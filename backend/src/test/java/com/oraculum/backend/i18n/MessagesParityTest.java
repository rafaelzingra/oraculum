package com.oraculum.backend.i18n;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/** Feature 044: pacotes de mensagens com as mesmas chaves e toda chave usada no código existente. */
@Tag("unit")
class MessagesParityTest {
    private static final Pattern KEY = Pattern.compile(
            "\"((?:auth|bill|family|calendar|invitation|request|member|pantry|product|name|photo|purchase|receipt"
                    + "|recipe|shopping|store|holiday|birthday)\\.[a-z_]+)\"");

    private static Properties load(String file) throws IOException {
        Properties properties = new Properties();
        try (InputStream in = MessagesParityTest.class.getResourceAsStream("/" + file)) {
            properties.load(new java.io.InputStreamReader(in, StandardCharsets.UTF_8));
        }
        return properties;
    }

    @Test
    void bothLanguagesHaveExactlyTheSameKeysAndNoBlankText() throws IOException {
        Properties pt = load("messages_pt.properties");
        Properties en = load("messages_en.properties");
        assertEquals(new TreeSet<>(pt.stringPropertyNames()), new TreeSet<>(en.stringPropertyNames()));
        pt.forEach((key, value) -> assertTrue(!value.toString().isBlank(), "pt vazio: " + key));
        en.forEach((key, value) -> assertTrue(!value.toString().isBlank(), "en vazio: " + key));
    }

    @Test
    void everyKeyUsedInTheCodeExists() throws IOException {
        Set<String> known = load("messages_pt.properties").stringPropertyNames();
        try (Stream<Path> files = Files.walk(Path.of("src", "main", "java"))) {
            for (Path file : files.filter(path -> path.toString().endsWith(".java")).toList()) {
                Matcher matcher = KEY.matcher(Files.readString(file, StandardCharsets.UTF_8));
                while (matcher.find()) {
                    assertTrue(known.contains(matcher.group(1)), "chave sem texto: " + matcher.group(1) + " em " + file);
                }
            }
        }
    }

    @Test
    void headerRuleIsEnglishOnlyWhenItStartsWithEn() {
        assertEquals(I18nConfig.EN, I18nConfig.languageOf("en"));
        assertEquals(I18nConfig.EN, I18nConfig.languageOf("en-US,en;q=0.9"));
        assertEquals(I18nConfig.PT, I18nConfig.languageOf(null));
        assertEquals(I18nConfig.PT, I18nConfig.languageOf("pt-BR"));
        assertEquals(I18nConfig.PT, I18nConfig.languageOf("fr"));
    }
}
