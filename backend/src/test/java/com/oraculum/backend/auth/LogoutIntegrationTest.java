package com.oraculum.backend.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.Date;
import java.util.UUID;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.reset;

/** Feature 051: encerramento real da sessão no servidor. */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class LogoutIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private JdbcTemplate jdbc;
    @MockitoSpyBean private RevokedSessionRepository revoked;
    @Value("${app.jwt.secret}") private String secret;
    private UUID user;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", user, user + "@logout.test");
    }

    @AfterEach
    void tearDown() {
        reset(revoked);
        jdbc.update("DELETE FROM app_user WHERE email LIKE '%@logout.test'");
        jdbc.update("DELETE FROM revoked_session");
    }

    private Cookie jwt(String token) {
        return new Cookie("jwt", token);
    }

    @Test
    void loggedOutTokenIsRefusedButAnotherSessionSurvives() throws Exception {
        String first = jwtService.generateToken(user);
        String second = jwtService.generateToken(user);
        mockMvc.perform(get("/auth/me").cookie(jwt(first))).andExpect(status().isOk());

        mockMvc.perform(post("/auth/logout").cookie(jwt(first)))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("jwt", 0))
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("HttpOnly")));

        mockMvc.perform(get("/auth/me").cookie(jwt(first))).andExpect(status().isForbidden());
        mockMvc.perform(get("/auth/me").cookie(jwt(second))).andExpect(status().isOk());
    }

    @Test
    void logoutIsIdempotentAndAcceptsMissingInvalidOrExpiredTokens() throws Exception {
        String token = jwtService.generateToken(user);
        mockMvc.perform(post("/auth/logout").cookie(jwt(token))).andExpect(status().isNoContent());
        mockMvc.perform(post("/auth/logout").cookie(jwt(token))).andExpect(status().isNoContent());
        mockMvc.perform(post("/auth/logout")).andExpect(status().isNoContent());
        mockMvc.perform(post("/auth/logout").cookie(jwt("garbage"))).andExpect(status().isNoContent());
        String expired = sign(Jwts.builder().id(UUID.randomUUID().toString()).subject(user.toString())
                .expiration(Date.from(Instant.now().minusSeconds(60))));
        mockMvc.perform(post("/auth/logout").cookie(jwt(expired))).andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("jwt", 0));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM revoked_session", Integer.class));
    }

    @Test
    void tokenWithoutJtiIsRefused() throws Exception {
        String forged = sign(Jwts.builder().subject(user.toString())
                .expiration(Date.from(Instant.now().plusSeconds(600))));
        mockMvc.perform(get("/auth/me").cookie(jwt(forged))).andExpect(status().isForbidden());
    }

    @Test
    void secondInstanceSharingTheDatabaseRefusesTheSameToken() throws Exception {
        String token = jwtService.generateToken(user);
        mockMvc.perform(post("/auth/logout").cookie(jwt(token))).andExpect(status().isNoContent());
        JwtAuthenticationFilter otherInstance = new JwtAuthenticationFilter(jwtService,
                new RevokedSessionRepository(jdbc));
        org.springframework.mock.web.MockHttpServletRequest request = new org.springframework.mock.web.MockHttpServletRequest();
        request.setCookies(jwt(token));
        otherInstance.doFilter(request, new org.springframework.mock.web.MockHttpServletResponse(),
                new org.springframework.mock.web.MockFilterChain());
        assertEquals(null, org.springframework.security.core.context.SecurityContextHolder.getContext()
                .getAuthentication());
    }

    @Test
    void writeFailureReturns500KeepsCookieAndSession() throws Exception {
        String token = jwtService.generateToken(user);
        doThrow(new org.springframework.dao.DataAccessResourceFailureException("down"))
                .when(revoked).revoke(any(), any());
        mockMvc.perform(post("/auth/logout").cookie(jwt(token)))
                .andExpect(status().isInternalServerError())
                .andExpect(header().doesNotExist("Set-Cookie"));
        reset(revoked);
        mockMvc.perform(get("/auth/me").cookie(jwt(token))).andExpect(status().isOk());
    }

    @Test
    void cleanupDeletesOnlyExpiredRows() {
        UUID old = UUID.randomUUID();
        UUID live = UUID.randomUUID();
        jdbc.update("INSERT INTO revoked_session (jti, expires_at) VALUES (?, now() - interval '1 hour')", old);
        jdbc.update("INSERT INTO revoked_session (jti, expires_at) VALUES (?, now() + interval '1 hour')", live);
        revoked.revoke(UUID.randomUUID(), Instant.now().plusSeconds(60));
        assertEquals(false, revoked.isRevoked(old));
        assertEquals(true, revoked.isRevoked(live));
    }

    private String sign(io.jsonwebtoken.JwtBuilder builder) {
        return builder.signWith(Keys.hmacShaKeyFor(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8)))
                .compact();
    }
}
