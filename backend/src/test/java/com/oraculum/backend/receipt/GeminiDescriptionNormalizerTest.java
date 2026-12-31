package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.oraculum.backend.product.Product;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class GeminiDescriptionNormalizerTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private HttpServer server;
    private final List<String> bodies = new CopyOnWriteArrayList<>();
    private final List<String> keyHeaders = new CopyOnWriteArrayList<>();
    private final List<String> paths = new CopyOnWriteArrayList<>();
    private volatile int status = 200;
    private volatile String responseText = "[]";
    private volatile boolean slowBody;

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            bodies.add(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            keyHeaders.add(String.valueOf(exchange.getRequestHeaders().getFirst("x-goog-api-key")));
            paths.add(exchange.getRequestURI().toString());
            byte[] payload = (status == 200 ? envelope(responseText) : "{}").getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(status, payload.length);
            try (OutputStream out = exchange.getResponseBody()) {
                if (slowBody) {
                    out.write(payload, 0, 1);
                    out.flush();
                    try {
                        Thread.sleep(1500);
                    } catch (InterruptedException ignored) {
                        Thread.currentThread().interrupt();
                    }
                    try {
                        out.write(payload, 1, payload.length - 1);
                    } catch (IOException ignored) {
                        // cliente já desistiu
                    }
                } else {
                    out.write(payload);
                }
            }
        });
        server.start();
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    private static String envelope(String text) {
        return "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":" + JSON.valueToTree(text) + "}]}}]}";
    }

    private GeminiDescriptionNormalizer client(String key, Duration budget) {
        return new GeminiDescriptionNormalizer(key, "test-model", "http://127.0.0.1:" + server.getAddress().getPort(),
                budget);
    }

    private GeminiDescriptionNormalizer client() {
        return client("secret-key", Duration.ofSeconds(5));
    }

    private static Product product(String name, String category) {
        return new Product(UUID.randomUUID(), UUID.randomUUID(), name, category, "unidade");
    }

    @Test
    void sendsOnlyDescriptionsAndProductsWithTheKeyInTheHeader() throws Exception {
        responseText = "[{\"i\":0,\"name\":\"Banana\",\"category\":\"produce\"}]";
        var result = client().normalize(List.of("banana prata  kg"), List.of(product("Arroz", "pantry_staples")));
        assertEquals(new DescriptionNormalizer.Normalized("Banana", "produce"), result.get("BANANA PRATA KG"));
        assertEquals(1, bodies.size());
        assertEquals("secret-key", keyHeaders.get(0));
        assertEquals("/v1beta/models/test-model:generateContent", paths.get(0));
        assertFalse(paths.get(0).contains("secret-key"));
        JsonNode body = JSON.readTree(bodies.get(0));
        assertEquals("application/json", body.at("/generationConfig/responseMimeType").asString());
        assertTrue(body.at("/generationConfig/responseSchema/items/properties/category/enum").isArray());
        JsonNode content = JSON.readTree(body.at("/contents/0/parts/0/text").asString());
        assertEquals("BANANA PRATA KG", content.at("/items/0/description").asString());
        assertEquals(1, content.get("items").get(0).size() - 1);
        assertEquals("Arroz", content.at("/products/0/name").asString());
        assertEquals(2, content.at("/products/0").size());
        assertFalse(bodies.get(0).contains("secret-key"));
        String instruction = body.at("/systemInstruction/parts/0/text").asString();
        assertTrue(instruction.contains("\"Frango\"") && instruction.contains("\"Carne de porco\"")
                && instruction.contains("\"Peixe\"") && instruction.contains("nunca entram"));
    }

    @Test
    void capsTheInputAtOneHundredDescriptionsAndFiveHundredProducts() throws Exception {
        List<String> descriptions = new ArrayList<>();
        for (int i = 0; i < 130; i++) descriptions.add("item " + i);
        descriptions.add("item 1");
        List<Product> products = new ArrayList<>();
        for (int i = 0; i < 600; i++) products.add(product(String.format("P%04d", i), "other"));
        client().normalize(descriptions, products);
        JsonNode content = JSON.readTree(JSON.readTree(bodies.get(0)).at("/contents/0/parts/0/text").asString());
        assertEquals(100, content.get("items").size());
        assertEquals(500, content.get("products").size());
    }

    @Test
    void dropsInvalidObjectsAndInvalidCategories() {
        responseText = "[{\"i\":0,\"name\":\"  Feijão   preto \",\"category\":\"other\"},"
                + "{\"i\":1,\"name\":\"A\",\"category\":\"produce\"},"
                + "{\"i\":2,\"name\":\"" + "x".repeat(51) + "\",\"category\":\"produce\"},"
                + "{\"i\":3,\"name\":\"Leite\",\"category\":\"nada\"},"
                + "{\"i\":3,\"name\":\"Duplicado\",\"category\":\"dairy_eggs_deli\"},"
                + "{\"i\":9,\"name\":\"Fora\",\"category\":\"produce\"},"
                + "{\"i\":\"4\",\"name\":\"Texto\",\"category\":\"produce\"}]";
        var result = client().normalize(List.of("a1", "a2", "a3", "a4", "a5"), List.of());
        assertEquals(new DescriptionNormalizer.Normalized("Feijão preto", null), result.get("A1"));
        assertEquals(new DescriptionNormalizer.Normalized("Leite", null), result.get("A4"));
        assertEquals(2, result.size());
    }

    @Test
    void capitalizesTheFirstLetterOfTheSuggestedName() {
        responseText = "[{\"i\":0,\"name\":\"coxa de frango\",\"category\":\"meat_seafood\"},"
                + "{\"i\":1,\"name\":\"óleo de soja\",\"category\":\"pantry_staples\"}]";
        var result = client().normalize(List.of("coxa temp sadia", "oleo liza"), List.of());
        assertEquals(new DescriptionNormalizer.Normalized("Coxa de frango", "meat_seafood"), result.get("COXA TEMP SADIA"));
        assertEquals(new DescriptionNormalizer.Normalized("Óleo de soja", "pantry_staples"), result.get("OLEO LIZA"));
    }

    @Test
    void returnsNothingForNonJsonAndNonOkStatuses() {
        responseText = "isto não é json";
        assertTrue(client().normalize(List.of("arroz"), List.of()).isEmpty());
        responseText = "{\"i\":0}";
        assertTrue(client().normalize(List.of("arroz"), List.of()).isEmpty());
        for (int code : new int[] {429, 500}) {
            status = code;
            assertTrue(client().normalize(List.of("arroz"), List.of()).isEmpty());
        }
    }

    @Test
    void givesUpWhenTheBodyArrivesTooSlowly() {
        slowBody = true;
        responseText = "[{\"i\":0,\"name\":\"Arroz\",\"category\":\"pantry_staples\"}]";
        long start = System.nanoTime();
        assertTrue(client("k", Duration.ofMillis(400)).normalize(List.of("arroz"), List.of()).isEmpty());
        assertTrue(Duration.ofNanos(System.nanoTime() - start).toMillis() < 1400);
    }

    @Test
    void withoutAKeyNoRequestIsMade() {
        assertTrue(client("", Duration.ofSeconds(1)).normalize(List.of("arroz"), List.of()).isEmpty());
        assertTrue(client(null, Duration.ofSeconds(1)).normalize(List.of("arroz"), List.of()).isEmpty());
        assertEquals(0, bodies.size());
    }
}
