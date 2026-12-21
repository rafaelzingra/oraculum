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

/**
 * Feature 052: fora da Lambda as fontes da AWS falham, o banco responde e a resposta continua 200 com blocos
 * independentes (SC-002), sem e-mail nem id.
 */
@SpringBootTest(properties = "auth.admin-emails=[\"admin@visao.test\"]")
@AutoConfigureMockMvc
@Tag("integration")
class AdminOverviewIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtService jwtService;

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM app_user WHERE email LIKE '%@visao.test'");
    }

    @Test
    void awsFailuresDoNotHideTheAccessBlock() throws Exception {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email, password_hash) VALUES (?, ?, ?)", id, "admin@visao.test", "x");
        jdbc.update("INSERT INTO login_event (id, user_id, created_at) VALUES (?, ?, now())", UUID.randomUUID(), id);

        String body = mockMvc.perform(get("/admin/overview").cookie(new Cookie("jwt", jwtService.generateToken(id))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deploy.status").value("error"))
                .andExpect(jsonPath("$.availability.status").value("error"))
                .andExpect(jsonPath("$.cost.status").value("error"))
                .andExpect(jsonPath("$.access.status").value("ok"))
                .andExpect(jsonPath("$.access.days.length()").value(14))
                .andExpect(jsonPath("$.access.totalLogins").isNumber())
                .andReturn().getResponse().getContentAsString();
        org.junit.jupiter.api.Assertions.assertFalse(body.contains("@visao.test"));
        org.junit.jupiter.api.Assertions.assertFalse(body.contains(id.toString()));
    }
}
