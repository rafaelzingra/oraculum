package com.oraculum.backend.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

/** Feature 052: login com senha grava um login_event; senha errada não grava. */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class LoginEventIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private PasswordEncoder passwordEncoder;

    private final String email = UUID.randomUUID() + "@evento.test";

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM app_user WHERE email LIKE '%@evento.test'");
    }

    private int events() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM login_event e JOIN app_user u ON u.id = e.user_id WHERE u.email = ?",
                Integer.class, email);
    }

    private void login(String password, int expected) throws Exception {
        mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().is(expected));
    }

    @Test
    void successfulLoginRecordsOneEventAndWrongPasswordNone() throws Exception {
        jdbc.update("INSERT INTO app_user (id, email, password_hash) VALUES (?, ?, ?)", UUID.randomUUID(), email,
                passwordEncoder.encode("Valid123!"));
        login("Errada123!", 401);
        assertEquals(0, events());
        login("Valid123!", 200);
        assertEquals(1, events());
    }
}
