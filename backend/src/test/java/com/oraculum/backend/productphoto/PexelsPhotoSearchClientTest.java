package com.oraculum.backend.productphoto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/** Feature 041, T002: o cliente real contra um Pexels local. */
@Tag("unit")
class PexelsPhotoSearchClientTest {
    private static final String KEY = "secret-key-123";
    private HttpServer server;
    private String baseUrl;
    private final AtomicInteger calls = new AtomicInteger();
    private final AtomicReference<String> authorization = new AtomicReference<>();
    private final AtomicReference<String> rawQuery = new AtomicReference<>();
    private volatile int status = 200;
    private volatile String body = "{\"photos\":[]}";

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/search", exchange -> {
            calls.incrementAndGet();
            authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
            rawQuery.set(exchange.getRequestURI().getRawQuery());
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    @Test
    void withoutKeyItNeverCallsTheNetwork() {
        var client = new PexelsPhotoSearchClient("", baseUrl);

        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.search("Rice"));
        assertEquals(0, calls.get());
    }

    @Test
    void sendsTheKeyAndTheEncodedQueryAndParsesOnlyTheNeededFields() {
        body = """
                {"photos":[
                 {"id":11,"url":"https://www.pexels.com/photo/11/","photographer":"Ann",
                  "photographer_url":"https://www.pexels.com/@ann","avg_color":"#fff",
                  "src":{"small":"https://images.pexels.com/photos/11/a.jpeg?h=130","large":"x"}},
                 {"id":12,"url":"","photographer":"Bob","photographer_url":"u","src":{"small":"s"}}]}
                """;
        var client = new PexelsPhotoSearchClient(KEY, baseUrl);

        List<PhotoSearchClient.Photo> photos = client.search("Arroz & feijão");

        assertEquals(KEY, authorization.get());
        assertTrue(rawQuery.get().contains("query=Arroz%20%26%20feij%C3%A3o"), rawQuery.get());
        assertTrue(rawQuery.get().contains("locale=pt-BR") && rawQuery.get().contains("per_page=8")
                && rawQuery.get().contains("orientation=square"));
        assertEquals(1, photos.size());
        assertEquals(new PhotoSearchClient.Photo("11", "https://images.pexels.com/photos/11/a.jpeg?h=130", "Ann",
                "https://www.pexels.com/@ann", "https://www.pexels.com/photo/11/"), photos.get(0));
    }

    @Test
    void failuresBecomeUnavailableWithoutLeakingTheKeyOrTheBody() {
        status = 500;
        body = "boom " + KEY;
        var client = new PexelsPhotoSearchClient(KEY, baseUrl);

        var error = assertThrows(PhotoSearchClient.Unavailable.class, () -> client.search("Rice"));

        assertFalse(error.getMessage().contains(KEY));
        assertFalse(error.getMessage().contains("boom"));
        status = 200;
        body = "not json";
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.search("Rice"));
    }
}
