package com.oraculum.backend.auth;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Feature 024: só o CloudFront (que injeta {@code X-Origin-Secret}) alcança a Function URL.
 * Sem {@code app.origin-secret} configurado (local e testes), o filtro não confere nada.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class OriginSecretFilter extends OncePerRequestFilter {
    static final String HEADER = "X-Origin-Secret";

    private final byte[] expected;

    public OriginSecretFilter(@Value("${app.origin-secret:}") String originSecret) {
        this.expected = originSecret == null ? new byte[0] : originSecret.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (expected.length == 0) {
            chain.doFilter(request, response);
            return;
        }
        String received = request.getHeader(HEADER);
        boolean valid = received != null
                && MessageDigest.isEqual(expected, received.getBytes(StandardCharsets.UTF_8));
        if (valid) {
            chain.doFilter(request, response);
        } else {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        }
    }
}
