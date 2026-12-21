package com.oraculum.backend.receipt;

import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.Locale;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * Busca a página pública da NFC-e. Redirecionamentos são seguidos manualmente e cada destino passa pela
 * {@link SefazHostPolicy}. Os logs registram só o motivo da falha e o host, nunca a query string ou o corpo.
 */
@Component
public class SefazClient {
    static final int MAX_REDIRECTS = 3;
    static final int MAX_BODY_BYTES = 2 * 1024 * 1024;
    static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(8);
    static final Duration TOTAL_BUDGET = Duration.ofSeconds(10);
    private static final Logger LOG = LoggerFactory.getLogger(SefazClient.class);

    public record Page(byte[] body, String charset, URI uri) {}

    private final SefazHostPolicy policy;
    private final HttpClient http;

    private final Duration budget;

    @Autowired
    public SefazClient(SefazHostPolicy policy) {
        this(policy, TOTAL_BUDGET);
    }

    SefazClient(SefazHostPolicy policy, Duration budget) {
        this.policy = policy;
        this.budget = budget;
        this.http = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER)
                .connectTimeout(CONNECT_TIMEOUT).build();
    }

    public Page fetch(URI start) {
        long startedAt = System.nanoTime();
        long deadline = startedAt + budget.toNanos();
        URI current = start;
        for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
            requireAllowed(current);
            Duration remaining = Duration.ofNanos(deadline - System.nanoTime());
            if (remaining.isNegative() || remaining.isZero()) throw failed("TOTAL_TIMEOUT", current, startedAt);
            HttpResponse<InputStream> response = send(current, remaining);
            int status = response.statusCode();
            if (status >= 300 && status < 400) {
                close(response);
                Optional<String> location = response.headers().firstValue("Location");
                if (location.isEmpty()) throw failed("REDIRECT_WITHOUT_LOCATION", current);
                try {
                    current = current.resolve(location.get().strip());
                } catch (IllegalArgumentException exception) {
                    throw new ReceiptExceptions.Unsupported("Redirecionamento inválido");
                }
                continue;
            }
            if (status != 200) {
                close(response);
                throw failed("STATUS_" + status, current);
            }
            String contentType = response.headers().firstValue("Content-Type").orElse("").toLowerCase(Locale.ROOT);
            if (!contentType.startsWith("text/html")) {
                close(response);
                throw failed("CONTENT_TYPE", current);
            }
            return new Page(readLimited(response, current), charset(contentType), current);
        }
        throw failed("TOO_MANY_REDIRECTS", current);
    }

    private void requireAllowed(URI uri) {
        if (!policy.allowsUri(uri)) {
            LOG.info("Consulta NFC-e recusada: destino fora da allowlist");
            throw new ReceiptExceptions.Unsupported("Destino fora da allowlist");
        }
        try {
            for (InetAddress address : InetAddress.getAllByName(uri.getHost())) {
                if (!policy.allowsAddress(address)) throw failed("BLOCKED_ADDRESS", uri);
            }
        } catch (UnknownHostException exception) {
            throw failed("DNS", uri);
        }
    }

    private HttpResponse<InputStream> send(URI uri, Duration timeout) {
        long startedAt = System.nanoTime();
        HttpRequest request = HttpRequest.newBuilder(uri).timeout(timeout).GET()
                .header("Accept", "text/html").header("User-Agent", "Mozilla/5.0 (compatible; Oraculum)").build();
        try {
            return http.send(request, HttpResponse.BodyHandlers.ofInputStream());
        } catch (HttpTimeoutException exception) {
            throw failed(timeoutReason(exception), uri, startedAt);
        } catch (IOException exception) {
            throw failed("NETWORK", uri);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw failed("INTERRUPTED", uri);
        }
    }

    private byte[] readLimited(HttpResponse<InputStream> response, URI uri) {
        try (InputStream body = response.body()) {
            byte[] bytes = body.readNBytes(MAX_BODY_BYTES + 1);
            if (bytes.length > MAX_BODY_BYTES) throw failed("TOO_LARGE", uri);
            return bytes;
        } catch (IOException exception) {
            throw failed("NETWORK", uri);
        }
    }

    private static String charset(String contentType) {
        for (String part : contentType.split(";")) {
            String value = part.strip();
            if (value.startsWith("charset=")) return value.substring("charset=".length()).replace("\"", "");
        }
        return null;
    }

    private static void close(HttpResponse<InputStream> response) {
        try {
            response.body().close();
        } catch (IOException ignored) {
            // corpo descartado
        }
    }

    private static ReceiptExceptions.LookupFailed failed(String reason, URI uri) {
        LOG.info("Consulta NFC-e falhou: motivo={} host={}", reason, uri.getHost());
        return new ReceiptExceptions.LookupFailed(reason);
    }

    private static ReceiptExceptions.LookupFailed failed(String reason, URI uri, long startedAt) {
        long elapsedMs = Duration.ofNanos(System.nanoTime() - startedAt).toMillis();
        LOG.info("Consulta NFC-e falhou: motivo={} host={} duracaoMs={}", reason, uri.getHost(), elapsedMs);
        return new ReceiptExceptions.LookupFailed(reason);
    }

    static String timeoutReason(HttpTimeoutException exception) {
        return exception instanceof HttpConnectTimeoutException ? "CONNECT_TIMEOUT" : "RESPONSE_TIMEOUT";
    }
}
