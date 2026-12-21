package com.oraculum.backend.receipt;

import java.io.IOException;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.Locale;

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
    static final Duration TOTAL_BUDGET = Duration.ofSeconds(14);
    /**
     * A SEFAZ derruba boa parte das conexões, em rajadas e mais ainda quando chegam seguidas, mesmo a partir do
     * Brasil. A espera dobra a cada falha, até o teto, enquanto couber no orçamento.
     */
    static final Duration FIRST_RETRY_DELAY = Duration.ofMillis(250);
    static final Duration MAX_RETRY_DELAY = Duration.ofSeconds(2);
    private static final Logger LOG = LoggerFactory.getLogger(SefazClient.class);

    public record Page(byte[] body, String charset, URI uri) {}

    private final SefazHostPolicy policy;
    private final SefazTransport transport;
    private final Duration budget;

    @Autowired
    public SefazClient(SefazHostPolicy policy, SefazTransport transport) {
        this(policy, transport, TOTAL_BUDGET);
    }

    SefazClient(SefazHostPolicy policy, SefazTransport transport, Duration budget) {
        this.policy = policy;
        this.transport = transport;
        this.budget = budget;
    }

    public Page fetch(URI start) {
        long startedAt = System.nanoTime();
        long deadline = startedAt + budget.toNanos();
        URI current = start;
        for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
            requireAllowed(current, startedAt);
            SefazTransport.Response response = send(current, startedAt, deadline);
            int status = response.status();
            if (status >= 300 && status < 400) {
                if (response.location() == null) throw failed("REDIRECT_WITHOUT_LOCATION", current, startedAt);
                try {
                    current = current.resolve(response.location().strip());
                } catch (IllegalArgumentException exception) {
                    throw new ReceiptExceptions.Unsupported("Redirecionamento inválido");
                }
                continue;
            }
            if (status != 200) throw failed("STATUS_" + status, current, startedAt);
            String contentType = response.contentType().toLowerCase(Locale.ROOT);
            if (!contentType.startsWith("text/html")) throw failed("CONTENT_TYPE", current, startedAt);
            if (response.body().length > MAX_BODY_BYTES) throw failed("TOO_LARGE", current, startedAt);
            return new Page(response.body(), charset(contentType), current);
        }
        throw failed("TOO_MANY_REDIRECTS", current, startedAt);
    }

    private void requireAllowed(URI uri, long startedAt) {
        if (!policy.allowsUri(uri)) {
            LOG.info("Consulta NFC-e recusada: destino fora da allowlist");
            throw new ReceiptExceptions.Unsupported("Destino fora da allowlist");
        }
        try {
            for (InetAddress address : InetAddress.getAllByName(uri.getHost())) {
                if (!policy.allowsAddress(address)) throw failed("BLOCKED_ADDRESS", uri, startedAt);
            }
        } catch (UnknownHostException exception) {
            throw failed("DNS", uri, startedAt);
        }
    }

    /** Repete só erro de rede; timeout não, porque já gastou o prazo da pessoa. */
    private SefazTransport.Response send(URI uri, long startedAt, long deadline) {
        try {
            Duration delay = FIRST_RETRY_DELAY;
            while (true) {
                Duration remaining = Duration.ofNanos(deadline - System.nanoTime());
                if (remaining.toMillis() <= 0) throw failed("TOTAL_TIMEOUT", uri, startedAt);
                try {
                    return transport.get(uri, remaining, MAX_BODY_BYTES);
                } catch (HttpTimeoutException exception) {
                    throw failed(timeoutReason(exception), uri, startedAt);
                } catch (IOException exception) {
                    if (System.nanoTime() + delay.toNanos() >= deadline) throw failed("NETWORK", uri, startedAt);
                }
                Thread.sleep(delay);
                delay = delay.multipliedBy(2).compareTo(MAX_RETRY_DELAY) > 0 ? MAX_RETRY_DELAY : delay.multipliedBy(2);
            }
        } catch (LambdaSefazTransport.FunctionFailedException exception) {
            throw failed("FETCH_FUNCTION", uri, startedAt);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw failed("INTERRUPTED", uri, startedAt);
        }
    }

    private static String charset(String contentType) {
        for (String part : contentType.split(";")) {
            String value = part.strip();
            if (value.startsWith("charset=")) return value.substring("charset=".length()).replace("\"", "");
        }
        return null;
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
