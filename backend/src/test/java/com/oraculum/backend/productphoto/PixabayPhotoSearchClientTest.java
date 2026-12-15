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

import static org.junit.jupiter.api.Assertions.assertArrayEquals;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/** Feature 041: o cliente real contra um Pixabay local (busca e download da miniatura). */
@Tag("unit")
class PixabayPhotoSearchClientTest {
    private static final String KEY = "secret-key-123";
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, 9, 9};
    private HttpServer server;
    private String baseUrl;
    private final AtomicInteger calls = new AtomicInteger();
    private final AtomicReference<String> rawQuery = new AtomicReference<>();
    private final List<String> rawQueries = new java.util.concurrent.CopyOnWriteArrayList<>();
    private volatile String strictBody = null;
    private volatile int status = 200;
    private volatile String body = "{\"hits\":[]}";
    private volatile String imageType = "image/jpeg";
    private volatile byte[] image = JPEG;

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/api/", exchange -> {
            calls.incrementAndGet();
            rawQuery.set(exchange.getRequestURI().getRawQuery());
            rawQueries.add(exchange.getRequestURI().getRawQuery());
            boolean strict = exchange.getRequestURI().getRawQuery().contains("colors=white");
            byte[] bytes = (strict && strictBody != null ? strictBody : body).getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.createContext("/photo/", exchange -> {
            exchange.getResponseHeaders().set("Content-Type", imageType);
            exchange.sendResponseHeaders(status, image.length);
            exchange.getResponseBody().write(image);
            exchange.close();
        });
        server.createContext("/redirect", exchange -> {
            exchange.getResponseHeaders().set("Location", baseUrl + "/photo/x.jpg");
            exchange.sendResponseHeaders(302, -1);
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
        var client = new PixabayPhotoSearchClient("", baseUrl);

        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.search("Rice", false));
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.download(baseUrl + "/photo/x.jpg"));
        assertEquals(0, calls.get());
    }

    @Test
    void sendsTheKeyAndTheEncodedQueryAndParsesOnlyTheNeededFields() {
        body = """
                {"total":2,"totalHits":2,"hits":[
                 {"id":11,"pageURL":"https://pixabay.com/photos/rice-11/","previewURL":"https://cdn.pixabay.com/photo/11/a_150.jpg",
                  "webformatURL":"https://pixabay.com/get/x_640.jpg","user":"Ann","user_id":42,"likes":3},
                 {"id":12,"pageURL":"","previewURL":"p","user":"Bob","user_id":1}]}
                """;
        var client = new PixabayPhotoSearchClient(KEY, baseUrl);

        List<PhotoSearchClient.Photo> photos = client.search("Arroz & feijão", true);

        assertEquals(1, rawQueries.size());
        assertTrue(rawQuery.get().contains("key=" + KEY), rawQuery.get());
        assertTrue(rawQuery.get().contains("q=Arroz%20%26%20feij%C3%A3o%20isolado"), rawQuery.get());
        assertTrue(rawQuery.get().contains("lang=pt") && rawQuery.get().contains("per_page=8")
                && rawQuery.get().contains("image_type=photo") && rawQuery.get().contains("safesearch=true")
                && rawQuery.get().contains("category=food") && rawQuery.get().contains("colors=white"));
        assertEquals(1, photos.size());
        assertEquals(new PhotoSearchClient.Photo("11", "https://cdn.pixabay.com/photo/11/a_150.jpg", "Ann",
                "https://pixabay.com/users/Ann-42/", "https://pixabay.com/photos/rice-11/"), photos.get(0));
    }

    @Test
    void failuresBecomeUnavailableWithoutLeakingTheKeyOrTheBody() {
        status = 500;
        body = "boom " + KEY;
        var client = new PixabayPhotoSearchClient(KEY, baseUrl);

        var error = assertThrows(PhotoSearchClient.Unavailable.class, () -> client.search("Rice", false));

        assertFalse(error.getMessage().contains(KEY));
        assertFalse(error.getMessage().contains("boom"));
        status = 200;
        body = "not json";
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.search("Rice", false));
    }

    @Test
    void withoutIsolatedResultsItFallsBackToTheNameOnlyAndKeepsTheFoodFilterChoice() {
        strictBody = "{\"hits\":[]}";
        body = """
                {"hits":[{"id":5,"pageURL":"https://pixabay.com/photos/soap-5/",
                  "previewURL":"https://cdn.pixabay.com/photo/5/s_150.jpg","user":"Bo","user_id":7}]}
                """;
        var client = new PixabayPhotoSearchClient(KEY, baseUrl);

        List<PhotoSearchClient.Photo> photos = client.search("Sabonete", false);

        assertEquals(1, photos.size());
        assertEquals(2, rawQueries.size());
        assertTrue(rawQueries.get(0).contains("q=Sabonete%20isolado") && rawQueries.get(0).contains("colors=white"));
        assertTrue(rawQueries.get(1).contains("q=Sabonete&") && !rawQueries.get(1).contains("colors="));
        assertFalse(rawQueries.get(0).contains("category=") || rawQueries.get(1).contains("category="));
    }

    @Test
    void downloadReturnsTheBytesOnlyForSmallImagesAndNeverFollowsRedirects() {
        var client = new PixabayPhotoSearchClient(KEY, baseUrl);

        var downloaded = client.download(baseUrl + "/photo/x.jpg");
        assertArrayEquals(JPEG, downloaded.bytes());
        assertEquals("image/jpeg", downloaded.contentType());

        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.download(baseUrl + "/redirect"));
        imageType = "text/html";
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.download(baseUrl + "/photo/x.jpg"));
        imageType = "image/png";
        image = new byte[PixabayPhotoSearchClient.MAX_IMAGE_BYTES + 1];
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.download(baseUrl + "/photo/x.jpg"));
        status = 404;
        image = JPEG;
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.download(baseUrl + "/photo/x.jpg"));
    }
}
