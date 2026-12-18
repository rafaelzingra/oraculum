package com.oraculum.backend.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.Date;
import java.util.UUID;

import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class LoginStateTokenTest {
    private static final String SECRET = "unit-test-secret-with-at-least-32-characters";
    private final JwtService jwt = new JwtService(SECRET, 3600);

    @Test
    void stateRoundTripsProviderAndNonce() {
        JwtService.LoginState state = jwt.parseLoginState(jwt.generateLoginState("google", "n-1"));
        assertEquals("google", state.provider());
        assertEquals("n-1", state.nonce());
    }

    @Test
    void expiredStateIsRejected() {
        String expired = Jwts.builder()
                .claim("purpose", JwtService.LOGIN_STATE_PURPOSE)
                .claim("prv", "google")
                .claim("nonce", "n")
                .expiration(new Date(System.currentTimeMillis() - 1000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)))
                .compact();
        assertThrows(JwtException.class, () -> jwt.parseLoginState(expired));
    }

    @Test
    void tamperedStateIsRejected() {
        String state = jwt.generateLoginState("google", "n");
        assertThrows(JwtException.class, () -> jwt.parseLoginState(state + "x"));
    }

    @Test
    void otherPurposesAreRejectedAsLoginState() {
        assertThrows(JwtException.class, () -> jwt.parseLoginState(jwt.generateToken(UUID.randomUUID())));
        assertThrows(JwtException.class,
                () -> jwt.parseLoginState(jwt.generateCalendarState(UUID.randomUUID(), UUID.randomUUID())));
    }

    @Test
    void loginStateIsRejectedAsSessionAndAsCalendarState() {
        String state = jwt.generateLoginState("google", "n");
        assertThrows(JwtException.class, () -> jwt.parseToken(state));
        assertThrows(JwtException.class, () -> jwt.parseCalendarState(state));
    }
}
