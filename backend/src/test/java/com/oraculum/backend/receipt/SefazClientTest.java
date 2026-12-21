package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;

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
        client = new SefazClient(new LocalStubHostPolicy(Set.of(stub.port())), new DirectSefazTransport(),
                Duration.ofSeconds(5));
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
        var slowClient = new SefazClient(new LocalStubHostPolicy(Set.of(stub.port())), new DirectSefazTransport(),
                Duration.ZERO);
        stub.respondHtml("/pagina", "<html>ok</html>".getBytes(StandardCharsets.UTF_8));
        assertThrows(ReceiptExceptions.LookupFailed.class, () -> slowClient.fetch(URI.create(stub.url("/pagina"))));
        assertEquals(0, stub.hits());
    }

    @Test
    void retriesDroppedConnectionsUntilThePageArrives() {
        var calls = new AtomicInteger();
        var page = withTransport((uri, timeout, maxBytes) -> {
            if (calls.incrementAndGet() < 4) throw new IOException("Connection reset");
            return new SefazTransport.Response(200, null, "text/html", new byte[] {1});
        }).fetch(URI.create(stub.url("/pagina")));
        assertArrayEquals(new byte[] {1}, page.body());
        assertEquals(4, calls.get());
    }

    @Test
    void spacesRetriesWithinTheBudgetAndNeverRetriesTimeoutOrFunctionFailure() {
        // Orçamento de 2 s e esperas de 250 ms, 500 ms e 1 s: a quarta tentativa é a última que cabe.
        assertEquals(4, attemptsUntilFailure(new IOException("Connection reset")));
        assertEquals(1, attemptsUntilFailure(new HttpTimeoutException("response")));
        assertEquals(1, attemptsUntilFailure(new LambdaSefazTransport.FunctionFailedException("x")));
    }

    @Test
    void stopsWaitingWhenInterrupted() {
        var calls = new AtomicInteger();
        var interrupted = withTransport((uri, timeout, maxBytes) -> {
            calls.incrementAndGet();
            Thread.currentThread().interrupt();
            throw new IOException("Connection reset");
        });
        assertThrows(ReceiptExceptions.LookupFailed.class, () -> interrupted.fetch(URI.create(stub.url("/pagina"))));
        assertTrue(Thread.interrupted());
        assertEquals(1, calls.get());
    }

    private int attemptsUntilFailure(Exception failure) {
        var calls = new AtomicInteger();
        var failing = withTransport((uri, timeout, maxBytes) -> {
            calls.incrementAndGet();
            if (failure instanceof IOException exception) throw exception;
            throw (RuntimeException) failure;
        }, Duration.ofSeconds(2));
        assertThrows(ReceiptExceptions.LookupFailed.class, () -> failing.fetch(URI.create(stub.url("/pagina"))));
        return calls.get();
    }

    private SefazClient withTransport(SefazTransport transport) {
        return withTransport(transport, Duration.ofSeconds(5));
    }

    private SefazClient withTransport(SefazTransport transport, Duration budget) {
        return new SefazClient(new LocalStubHostPolicy(Set.of(stub.port())), transport, budget);
    }
}
