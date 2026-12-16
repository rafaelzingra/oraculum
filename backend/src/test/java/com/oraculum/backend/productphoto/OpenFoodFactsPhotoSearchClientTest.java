package com.oraculum.backend.productphoto;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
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

/** Feature 041: o cliente real contra um Open Food Facts local (busca e download da foto). */
@Tag("unit")
class OpenFoodFactsPhotoSearchClientTest {
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, 9, 9};
    private HttpServer server;
    private String baseUrl;
    private final AtomicInteger calls = new AtomicInteger();
    private final AtomicReference<String> rawQuery = new AtomicReference<>();
    private final AtomicReference<String> userAgent = new AtomicReference<>();
    private volatile int status = 200;
    private volatile String body = "{\"products\":[]}";
    private volatile String imageType = "image/jpeg";
    private volatile byte[] image = JPEG;

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/cgi/search.pl", exchange -> {
            calls.incrementAndGet();
            rawQuery.set(exchange.getRequestURI().getRawQuery());
            userAgent.set(exchange.getRequestHeaders().getFirst("User-Agent"));
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.createContext("/images/", exchange -> {
            userAgent.set(exchange.getRequestHeaders().getFirst("User-Agent"));
            exchange.getResponseHeaders().set("Content-Type", imageType);
            exchange.sendResponseHeaders(status, image.length);
            exchange.getResponseBody().write(image);
            exchange.close();
        });
        server.createContext("/redirect", exchange -> {
            exchange.getResponseHeaders().set("Location", baseUrl + "/images/x.jpg");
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
    void disabledItNeverCallsTheNetwork() {
        var client = new OpenFoodFactsPhotoSearchClient(false, baseUrl, "");

        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.search("Arroz"));
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.download(baseUrl + "/images/x.jpg"));
        assertEquals(0, calls.get());
    }

    @Test
    void sendsTheUserAgentAndTheEncodedQueryAndKeepsOnlyProductsWithFrontPhoto() {
        body = """
                {"count":3,"products":[
                 {"code":"7891000100103","product_name":"Leite condensado","product_name_pt":"Leite Condensado Moça",
                  "brands":"Moça,Nestlé","image_front_small_url":"https://images.openfoodfacts.org/images/products/789/a.200.jpg"},
                 {"code":"7896","product_name":"Sem foto","brands":"X"},
                 {"code":"abc","product_name":"Código ruim","image_front_small_url":"https://images.openfoodfacts.org/b.jpg"},
                 {"code":"7897","product_name":"Leite","brands":"Itambé","image_front_small_url":"https://images.openfoodfacts.org/c.jpg"}]}
                """;
        var client = new OpenFoodFactsPhotoSearchClient(true, baseUrl, "me@example.com");

        List<PhotoSearchClient.Photo> photos = client.search("Arroz & feijão");

        assertEquals("Oraculum/1.0 (me@example.com)", userAgent.get());
        assertTrue(rawQuery.get().contains("search_terms=Arroz%20%26%20feij%C3%A3o"), rawQuery.get());
        assertTrue(rawQuery.get().contains("json=1") && rawQuery.get().contains("cc=br")
                && rawQuery.get().contains("lc=pt") && rawQuery.get().contains("page_size=24"), rawQuery.get());
        assertEquals(2, photos.size());
        assertEquals(new PhotoSearchClient.Photo("7891000100103",
                "https://images.openfoodfacts.org/images/products/789/a.200.jpg", "Leite Condensado Moça",
                "https://world.openfoodfacts.org/product/7891000100103",
                "https://world.openfoodfacts.org/product/7891000100103"), photos.get(0));
        assertEquals("Leite · Itambé", photos.get(1).photographer());
    }

    @Test
    void userAgentWithoutContactIsJustTheAppName() {
        assertEquals("Oraculum/1.0", OpenFoodFactsPhotoSearchClient.userAgent(" "));
        assertEquals("Oraculum/1.0 (ab)", OpenFoodFactsPhotoSearchClient.userAgent("a\r\nb"));
    }

    @Test
    void failuresBecomeUnavailableWithoutLeakingTheBody() {
        status = 500;
        body = "boom";
        var client = new OpenFoodFactsPhotoSearchClient(true, baseUrl, "");

        var error = assertThrows(PhotoSearchClient.Unavailable.class, () -> client.search("Arroz"));

        assertFalse(error.getMessage().contains("boom"));
        status = 200;
        body = "not json";
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.search("Arroz"));
    }

    @Test
    void downloadReturnsTheBytesOnlyForSmallImagesAndNeverFollowsRedirects() {
        var client = new OpenFoodFactsPhotoSearchClient(true, baseUrl, "");

        var downloaded = client.download(baseUrl + "/images/x.jpg");
        assertArrayEquals(JPEG, downloaded.bytes());
        assertEquals("image/jpeg", downloaded.contentType());
        assertEquals("Oraculum/1.0", userAgent.get());

        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.download(baseUrl + "/redirect"));
        imageType = "text/html";
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.download(baseUrl + "/images/x.jpg"));
        imageType = "image/png";
        image = new byte[OpenFoodFactsPhotoSearchClient.MAX_IMAGE_BYTES + 1];
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.download(baseUrl + "/images/x.jpg"));
        status = 404;
        image = JPEG;
        assertThrows(PhotoSearchClient.Unavailable.class, () -> client.download(baseUrl + "/images/x.jpg"));
    }
}
