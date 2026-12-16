package com.oraculum.backend.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Feature 047: leituras de avisos por pessoa. */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class NotificationReadIntegrationTest {
    private static final String URL = "/users/me/notification-reads";

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private JdbcTemplate jdbc;
    private UUID user;
    private UUID other;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        other = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?), (?, ?)", user, user + "@notif.test", other,
                other + "@notif.test");
    }

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM app_user WHERE email LIKE '%@notif.test'");
    }

    private MockHttpServletRequestBuilder as(UUID id, MockHttpServletRequestBuilder request) {
        return request.cookie(new Cookie("jwt", jwtService.generateToken(id)));
    }

    private MockHttpServletRequestBuilder write(UUID id, String body) {
        return as(id, put(URL).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void writesAreIdempotentAndPrivateToThePerson() throws Exception {
        mockMvc.perform(as(user, get(URL))).andExpect(status().isOk()).andExpect(jsonPath("$.keys.length()").value(0));
        mockMvc.perform(write(user, "{\"keys\":[\"event:1:2026-12-15\",\"pantry:p:out_of_stock:x\"]}"))
                .andExpect(status().isNoContent());
        mockMvc.perform(write(user, "{\"keys\":[\"event:1:2026-12-15\"]}")).andExpect(status().isNoContent());
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.keys.length()").value(2));
        mockMvc.perform(as(other, get(URL))).andExpect(jsonPath("$.keys.length()").value(0));
    }

    @Test
    void rejectsInvalidKeyLists() throws Exception {
        String tooLong = "a".repeat(201);
        StringBuilder many = new StringBuilder("{\"keys\":[");
        for (int i = 0; i < 201; i++) many.append(i == 0 ? "" : ",").append("\"k").append(i).append('"');
        many.append("]}");
        String[] invalid = {"{}", "null", "{\"keys\":[]}", "{\"keys\":\"a\"}", "{\"keys\":[1]}", "{\"keys\":[\"\"]}",
            "{\"keys\":[\"a\",\"a\"]}", "{\"keys\":[\"" + tooLong + "\"]}", many.toString(), "{",
            "{\"keys\":[\"a\"],\"x\":1}"};
        for (String body : invalid) {
            mockMvc.perform(write(user, body)).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"))
                    .andExpect(jsonPath("$.error").value("Chaves de avisos inválidas."));
        }
        mockMvc.perform(write(user, "{\"keys\":[\"" + "a".repeat(200) + "\"]}")).andExpect(status().isNoContent());
        mockMvc.perform(put(URL).header("Accept-Language", "en").cookie(new Cookie("jwt", jwtService.generateToken(user)))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(jsonPath("$.error").value("Invalid notification keys."));
    }

    @Test
    void requiresASession() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
        mockMvc.perform(put(URL).contentType(MediaType.APPLICATION_JSON).content("{\"keys\":[\"a\"]}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void expiresOldReadsOnlyForWindowedTypesAndOnlyForTheCaller() throws Exception {
        for (String key : new String[] {"event:1:d", "special:d:k:t", "bill:1:d", "list:1:t", "pantry:p:out:x",
            "suggestion:p"}) {
            jdbc.update("INSERT INTO notification_read (user_id, key, read_at) VALUES (?, ?, now() - interval '31 days')",
                    user, key);
        }
        jdbc.update("INSERT INTO notification_read (user_id, key, read_at) VALUES (?, ?, now() - interval '31 days')",
                other, "event:1:d");
        mockMvc.perform(write(user, "{\"keys\":[\"new\"]}")).andExpect(status().isNoContent());
        assertEquals(java.util.List.of("new", "pantry:p:out:x", "suggestion:p"), jdbc.queryForList(
                "SELECT key FROM notification_read WHERE user_id = ? ORDER BY key", String.class, user));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM notification_read WHERE user_id = ?",
                Integer.class, other));
    }
}
