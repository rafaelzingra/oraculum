package com.oraculum.backend.auth;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {
    /** Finalidade do token de {@code state} do consentimento do calendário (Feature 028). */
    public static final String CALENDAR_STATE_PURPOSE = "calendar-state";
    public static final String LOGIN_STATE_PURPOSE = "login-state";
    private static final String PURPOSE_CLAIM = "purpose";
    private static final long CALENDAR_STATE_SECONDS = 600;

    private final SecretKey key;
    private final long expirationSeconds;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-seconds:14400}") long expirationSeconds) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationSeconds = expirationSeconds;
    }

    public String generateToken(UUID userId) {
        Instant now = Instant.now();
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .subject(userId.toString())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(expirationSeconds)))
                .signWith(key)
                .compact();
    }

    /** Token de sessão. Tokens com {@code purpose} (como o {@code state} do calendário) são rejeitados. */
    public Claims parseToken(String token) {
        Claims claims = parse(token);
        if (claims.get(PURPOSE_CLAIM) != null || claims.getSubject() == null) {
            throw new JwtException("Token não é de sessão.");
        }
        sessionId(claims);
        return claims;
    }

    /** {@code jti} e expiração do token de sessão (assinatura e validade verificadas). */
    public SessionToken parseSession(String token) {
        Claims claims = parseToken(token);
        return new SessionToken(sessionId(claims), claims.getExpiration().toInstant());
    }

    private UUID sessionId(Claims claims) {
        try {
            return UUID.fromString(claims.getId());
        } catch (RuntimeException exception) {
            throw new JwtException("Token sem jti válido.", exception);
        }
    }

    /** {@code state} de 10 minutos, com usuário e família e sem o {@code sub} de sessão. */
    public String generateCalendarState(UUID userId, UUID familyId) {
        Instant now = Instant.now();
        return Jwts.builder()
                .claim(PURPOSE_CLAIM, CALENDAR_STATE_PURPOSE)
                .claim("uid", userId.toString())
                .claim("fid", familyId.toString())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(CALENDAR_STATE_SECONDS)))
                .signWith(key)
                .compact();
    }

    /** Usuário e família do {@code state}; rejeita qualquer token que não tenha a finalidade do calendário. */
    public CalendarState parseCalendarState(String token) {
        Claims claims = parse(token);
        if (!CALENDAR_STATE_PURPOSE.equals(claims.get(PURPOSE_CLAIM)) || claims.getSubject() != null) {
            throw new JwtException("Token não é um state de calendário.");
        }
        try {
            return new CalendarState(UUID.fromString(claims.get("uid", String.class)),
                    UUID.fromString(claims.get("fid", String.class)));
        } catch (RuntimeException exception) {
            throw new JwtException("State de calendário inválido.", exception);
        }
    }

    /** {@code state} do login federado: provedor e nonce, 10 minutos, sem estado no servidor (Feature 024). */
    public String generateLoginState(String provider, String nonce) {
        Instant now = Instant.now();
        return Jwts.builder()
                .claim(PURPOSE_CLAIM, LOGIN_STATE_PURPOSE)
                .claim("prv", provider)
                .claim("nonce", nonce)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(CALENDAR_STATE_SECONDS)))
                .signWith(key)
                .compact();
    }

    /** Provedor e nonce do {@code state}; rejeita qualquer token sem a finalidade de login. */
    public LoginState parseLoginState(String token) {
        Claims claims = parse(token);
        if (!LOGIN_STATE_PURPOSE.equals(claims.get(PURPOSE_CLAIM)) || claims.getSubject() != null) {
            throw new JwtException("Token não é um state de login.");
        }
        String provider = claims.get("prv", String.class);
        String nonce = claims.get("nonce", String.class);
        if (provider == null || nonce == null) {
            throw new JwtException("State de login inválido.");
        }
        return new LoginState(provider, nonce);
    }

    private Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public record SessionToken(UUID jti, Instant expiresAt) {
    }

    public record CalendarState(UUID userId, UUID familyId) {
    }

    public record LoginState(String provider, String nonce) {
    }
}
