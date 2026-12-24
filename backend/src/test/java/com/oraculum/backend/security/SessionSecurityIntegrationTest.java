package com.oraculum.backend.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.UUID;

import javax.crypto.SecretKey;

import com.oraculum.backend.auth.JwtService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

/** Feature 056, itens 2 e 4: JWT e cookie da sessão, logout e superfície pública (actuator). */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class SessionSecurityIntegrationTest {
    private static final String PASSWORD = "Valid123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Value("${app.jwt.secret}") private String secret;

    private UUID user;
    private String email;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        email = user + "@session.test";
        jdbc.update("INSERT INTO app_user (id, email, password_hash) VALUES (?, ?, ?)", user, email,
                passwordEncoder.encode(PASSWORD));
    }

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
        jdbc.update("DELETE FROM login_attempt WHERE email = ?", email);
    }

    private int statusOf(String token) throws Exception {
        return mockMvc.perform(get("/auth/me").cookie(new Cookie("jwt", token))).andReturn().getResponse().getStatus();
    }

    private SecretKey key(String text) {
        return Keys.hmacShaKeyFor(text.getBytes(StandardCharsets.UTF_8));
    }

    private static String base64(String json) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(json.getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void validTokenAuthenticates() throws Exception {
        assertEquals(200, statusOf(jwtService.generateToken(user)));
    }

    @Test
    void tokenWithAlgNoneIsRefused() throws Exception {
        long exp = Instant.now().plusSeconds(600).getEpochSecond();
        String token = base64("{\"alg\":\"none\"}") + "." + base64("{\"jti\":\"" + UUID.randomUUID() + "\",\"sub\":\"" + user + "\",\"exp\":" + exp + "}") + ".";
        assertEquals(403, statusOf(token));
    }

    @Test
    void tokenWithTamperedPayloadIsRefused() throws Exception {
        String[] parts = jwtService.generateToken(user).split("\\.");
        long exp = Instant.now().plusSeconds(600).getEpochSecond();
        String forged = parts[0] + "." + base64("{\"jti\":\"" + UUID.randomUUID() + "\",\"sub\":\"" + UUID.randomUUID() + "\",\"exp\":" + exp + "}") + "." + parts[2];
        assertEquals(403, statusOf(forged));
    }

    @Test
    void tokenSignedWithAnotherSecretIsRefused() throws Exception {
        String token = Jwts.builder().id(UUID.randomUUID().toString()).subject(user.toString()).expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(key("another-secret-with-more-than-thirty-two-bytes")).compact();
        assertEquals(403, statusOf(token));
    }

    @Test
    void expiredTokenIsRefused() throws Exception {
        String token = Jwts.builder().id(UUID.randomUUID().toString()).subject(user.toString()).expiration(Date.from(Instant.now().minusSeconds(5)))
                .signWith(key(secret)).compact();
        assertEquals(403, statusOf(token));
    }

    @Test
    void tokenOfAnUnknownUserDoesNotGetData() throws Exception {
        assertEquals(401, statusOf(jwtService.generateToken(UUID.randomUUID())));
    }

    @Test
    void tokenWithoutSubjectOrWithGarbageIsRefused() throws Exception {
        String noSubject = Jwts.builder().id(UUID.randomUUID().toString()).expiration(Date.from(Instant.now().plusSeconds(600))).signWith(key(secret)).compact();
        assertEquals(403, statusOf(noSubject));
        assertEquals(403, statusOf("not-a-jwt"));
    }

    @Test
    void loginCookieIsHttpOnlyStrictAndExpires() throws Exception {
        String cookie = mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getHeader("Set-Cookie");
        assertTrue(cookie.startsWith("jwt="));
        assertTrue(cookie.contains("HttpOnly"));
        assertTrue(cookie.contains("SameSite=Strict"));
        assertTrue(cookie.contains("Path=/"));
        assertTrue(cookie.contains("Max-Age=14400"));
    }

    @Test
    void logoutExpiresTheCookieOnTheClient() throws Exception {
        String cookie = mockMvc.perform(post("/auth/logout")).andExpect(status().isNoContent())
                .andReturn().getResponse().getHeader("Set-Cookie");
        assertTrue(cookie.startsWith("jwt=;"));
        assertTrue(cookie.contains("Max-Age=0"));
        assertTrue(cookie.contains("HttpOnly"));
    }

    @Test
    void onlyHealthIsExposedAndWithoutDetails() throws Exception {
        String health = mockMvc.perform(get("/actuator/health")).andExpect(status().isOk()).andReturn().getResponse()
                .getContentAsString();
        assertEquals("{\"status\":\"UP\"}", health);
        for (String path : new String[] {"/actuator", "/actuator/env", "/actuator/beans", "/actuator/info",
                "/actuator/heapdump", "/actuator/health/db"}) {
            int code = mockMvc.perform(get(path)).andReturn().getResponse().getStatus();
            assertFalse(code == 200, path + " respondeu 200");
        }
    }

    @Test
    void wrongMethodOnPublicEndpointsIsNotServed() throws Exception {
        assertEquals(405, mockMvc.perform(get("/auth/login")).andReturn().getResponse().getStatus());
        assertEquals(405, mockMvc.perform(get("/auth/register")).andReturn().getResponse().getStatus());
        assertEquals(405, mockMvc.perform(get("/families/invitations/lookup")).andReturn().getResponse().getStatus());
    }
}
