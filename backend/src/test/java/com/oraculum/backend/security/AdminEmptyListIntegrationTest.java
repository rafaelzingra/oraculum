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

/** Feature 052: com ADMIN_EMAILS vazio, todo usuário logado vê o painel; sem sessão continua 401. */
@SpringBootTest(properties = "auth.admin-emails=")
@AutoConfigureMockMvc
@Tag("integration")
class AdminEmptyListIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtService jwtService;

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM app_user WHERE email LIKE '%@vazio.test'");
    }

    @Test
    void emptyAdminListOpensThePanelToLoggedUsersOnly() throws Exception {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email, password_hash) VALUES (?, ?, ?)", id, "qualquer@vazio.test", "x");
        mockMvc.perform(get("/admin/overview").cookie(new Cookie("jwt", jwtService.generateToken(id))))
                .andExpect(status().isOk());
        mockMvc.perform(get("/auth/me").cookie(new Cookie("jwt", jwtService.generateToken(id))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.admin").value(true));
        mockMvc.perform(get("/admin/overview")).andExpect(status().isUnauthorized());
    }
}
