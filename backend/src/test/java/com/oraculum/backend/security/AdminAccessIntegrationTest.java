package com.oraculum.backend.security;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

/** Feature 052: /admin/overview é 401 sem sessão, 404 para quem não é admin e 200 para admin. */
@SpringBootTest(properties = "auth.admin-emails=[\"admin@painel.test\"]")
@AutoConfigureMockMvc
@Tag("integration")
class AdminAccessIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtService jwtService;

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM app_user WHERE email LIKE '%@painel.test'");
    }

    private Cookie session(String email) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email, password_hash) VALUES (?, ?, ?)", id, email, "x");
        return new Cookie("jwt", jwtService.generateToken(id));
    }

    @Test
    void withoutSessionIs401() throws Exception {
        mockMvc.perform(get("/admin/overview")).andExpect(status().isUnauthorized());
    }

    @Test
    void nonAdminGets404AndMeSaysNotAdmin() throws Exception {
        Cookie cookie = session("comum@painel.test");
        mockMvc.perform(get("/admin/overview").cookie(cookie)).andExpect(status().isNotFound());
        mockMvc.perform(get("/auth/me").cookie(cookie)).andExpect(status().isOk())
                .andExpect(jsonPath("$.admin").value(false));
    }

    @Test
    void adminGets200AndMeSaysAdmin() throws Exception {
        Cookie cookie = session("admin@painel.test");
        mockMvc.perform(get("/admin/overview").cookie(cookie)).andExpect(status().isOk());
        mockMvc.perform(get("/auth/me").cookie(cookie)).andExpect(jsonPath("$.admin").value(true));
    }
}
