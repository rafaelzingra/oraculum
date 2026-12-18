package com.oraculum.backend.receipt;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

/** Servidor HTTP do JDK que simula a consulta pública da SEFAZ nos testes. */
final class SefazStub implements AutoCloseable {
    record Response(int status, String contentType, byte[] body, String location) {}

    static final String PAGE_PATH = "/NFCeConsultaPublica/Paginas/ConsultaQRCode.aspx";
    static final String KEY = "35261212345678000195650010000001231123456784";

    private final HttpServer server;
    private final Map<String, Response> responses = new ConcurrentHashMap<>();
    private final AtomicInteger hits = new AtomicInteger();

    SefazStub() {
        try {
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
        server.createContext("/", this::handle);
        server.start();
    }

    static byte[] fixture() {
        try (InputStream input = SefazStub.class.getResourceAsStream("/receipt/sefaz-sp-nfce.html")) {
            return input.readAllBytes();
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    int port() {
        return server.getAddress().getPort();
    }

    String url(String path) {
        return "http://127.0.0.1:" + port() + path;
    }

    String qr() {
        return url(PAGE_PATH) + "?p=" + KEY + "|2|1|1|0123456789ABCDEF0123456789ABCDEF01234567";
    }

    int hits() {
        return hits.get();
    }

    void reset() {
        responses.clear();
        hits.set(0);
    }

    void respond(String path, Response response) {
        responses.put(path, response);
    }

    void respondHtml(String path, byte[] html) {
        respond(path, new Response(200, "text/html; charset=utf-8", html, null));
    }

    void redirect(String path, String location) {
        respond(path, new Response(302, null, new byte[0], location));
    }

    private void handle(HttpExchange exchange) throws IOException {
        hits.incrementAndGet();
        Response response = responses.getOrDefault(exchange.getRequestURI().getPath(),
                new Response(404, "text/plain", "missing".getBytes(StandardCharsets.UTF_8), null));
        if (response.contentType() != null) exchange.getResponseHeaders().set("Content-Type", response.contentType());
        if (response.location() != null) exchange.getResponseHeaders().set("Location", response.location());
        exchange.sendResponseHeaders(response.status(), response.body().length == 0 ? -1 : response.body().length);
        if (response.body().length > 0) exchange.getResponseBody().write(response.body());
        exchange.close();
    }

    @Override
    public void close() {
        server.stop(0);
    }
}
