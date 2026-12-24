package com.oraculum.backend.receipt;

import java.io.IOException;
import java.net.URI;
import java.time.Duration;

/**
 * Um único GET na SEFAZ, sem seguir redirecionamento. Quem valida o destino, repete e limita é o
 * {@link SefazClient}. Timeout sai como {@link java.net.http.HttpTimeoutException}; os demais erros de rede,
 * como {@link IOException}.
 */
interface SefazTransport {
    /** {@code body} tem no máximo {@code maxBytes + 1} bytes: o byte a mais indica que passou do limite. */
    record Response(int status, String location, String contentType, byte[] body) {}

    Response get(URI uri, Duration timeout, int maxBytes) throws IOException, InterruptedException;
}
