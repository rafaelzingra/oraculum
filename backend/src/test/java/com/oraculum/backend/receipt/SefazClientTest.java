package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.net.URI;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Set;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class SefazClientTest {
    private SefazStub stub;
    private SefazStub outside;
    private SefazClient client;

    @BeforeEach
    void setUp() {
        stub = new SefazStub();
        outside = new SefazStub();
        client = new SefazClient(new LocalStubHostPolicy(Set.of(stub.port())), Duration.ofSeconds(5));
    }

    @AfterEach
    void tearDown() {
        stub.close();
        outside.close();
    }

    @Test
    void followsAllowedRedirectsAndReturnsTheHtml() {
        stub.redirect("/curto", "/meio");
        stub.redirect("/meio", stub.url("/pagina"));
        stub.respondHtml("/pagina", "<html>ok</html>".getBytes(StandardCharsets.UTF_8));
        var page = client.fetch(URI.create(stub.url("/curto")));
        assertArrayEquals("<html>ok</html>".getBytes(StandardCharsets.UTF_8), page.body());
        assertEquals("utf-8", page.charset());
        assertEquals(3, stub.hits());
    }

    @Test
    void distinguishesConnectionTimeoutFromResponseTimeout() {
        assertEquals("CONNECT_TIMEOUT", SefazClient.timeoutReason(new HttpConnectTimeoutException("connect")));
        assertEquals("RESPONSE_TIMEOUT", SefazClient.timeoutReason(new HttpTimeoutException("response")));
    }

    @Test
    void refusesRedirectsOutsideTheAllowlistWithoutContactingTheDestination() {
        stub.redirect("/curto", outside.url("/pagina"));
        outside.respondHtml("/pagina", "<html>x</html>".getBytes(StandardCharsets.UTF_8));
        assertThrows(ReceiptExceptions.Unsupported.class, () -> client.fetch(URI.create(stub.url("/curto"))));
        assertThrows(ReceiptExceptions.Unsupported.class, () -> client.fetch(URI.create(outside.url("/pagina"))));
        assertEquals(0, outside.hits());
    }

    @Test
    void limitsTheNumberOfRedirects() {
        for (int i = 0; i < 5; i++) stub.redirect("/r" + i, "/r" + (i + 1));
        assertThrows(ReceiptExceptions.LookupFailed.class, () -> client.fetch(URI.create(stub.url("/r0"))));
        assertEquals(SefazClient.MAX_REDIRECTS + 1, stub.hits());
    }

    @Test
    void failsOnUnexpectedStatusContentTypeOrOversizedBody() {
        stub.respond("/erro", new SefazStub.Response(500, "text/html", "x".getBytes(StandardCharsets.UTF_8), null));
        stub.respond("/json", new SefazStub.Response(200, "application/json", "{}".getBytes(StandardCharsets.UTF_8), null));
        stub.respond("/grande", new SefazStub.Response(200, "text/html", new byte[SefazClient.MAX_BODY_BYTES + 1], null));
        stub.redirect("/sem-destino", null);
        for (String path : new String[] {"/erro", "/json", "/grande", "/inexistente", "/sem-destino"}) {
            assertThrows(ReceiptExceptions.LookupFailed.class, () -> client.fetch(URI.create(stub.url(path))), path);
        }
    }

    @Test
    void failsWhenTheBudgetIsExhausted() {
        var slowClient = new SefazClient(new LocalStubHostPolicy(Set.of(stub.port())), Duration.ZERO);
        stub.respondHtml("/pagina", "<html>ok</html>".getBytes(StandardCharsets.UTF_8));
        assertThrows(ReceiptExceptions.LookupFailed.class, () -> slowClient.fetch(URI.create(stub.url("/pagina"))));
        assertEquals(0, stub.hits());
    }
}
