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
import org.springframework.test.web.servlet.MockMvc;

/**
 * Feature 056, item 5: a chave do limite é o e-mail com {@code trim} e minúsculas. Maiúsculas e espaços não
 * contornam o limite; {@code +alias} é outra chave (achado médio no relatório, sem correção neste PR).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class LoginAttemptKeyIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM login_attempt WHERE email LIKE '%@key.test'");
    }

    private int failWith(String email) throws Exception {
        return mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"wrong\"}")).andReturn().getResponse().getStatus();
    }

    @Test
    void caseAndSpacesShareTheSameKey() throws Exception {
        String base = UUID.randomUUID() + "@key.test";
        for (String variant : new String[] {base, base.toUpperCase(), " " + base, base + " ", "  " + base.toUpperCase() + " "}) {
            assertEquals(401, failWith(variant));
        }
        assertEquals(5, jdbc.queryForObject("SELECT failures FROM login_attempt WHERE email = ?", Integer.class, base));
        mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\" " + base.toUpperCase() + "\",\"password\":\"wrong\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void plusAliasIsAnotherKey() throws Exception {
        String local = UUID.randomUUID().toString();
        for (int i = 0; i < 6; i++) {
            assertEquals(401, failWith(local + "+" + i + "@key.test"));
        }
        assertEquals(6, jdbc.queryForObject("SELECT COUNT(*) FROM login_attempt WHERE email LIKE ?", Integer.class,
                local + "+%@key.test"));
    }
}
