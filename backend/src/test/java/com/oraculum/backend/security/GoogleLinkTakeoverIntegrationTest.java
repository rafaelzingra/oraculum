package com.oraculum.backend.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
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
import org.springframework.test.web.servlet.ResultActions;

import com.oraculum.backend.federated.FederatedIdentityService;

/**
 * Feature 056, F-03, com Postgres real: alguém cadastra por senha um e-mail da lista que ainda não tem conta;
 * quando o dono entra com Google verificado, ele assume a mesma conta, a senha de quem cadastrou deixa de valer
 * (401) e o login Google continua funcionando.
 */
@SpringBootTest(properties = "auth.allowed-emails=[\"dono@f03.test\"]")
@AutoConfigureMockMvc
@Tag("integration")
class GoogleLinkTakeoverIntegrationTest {
    private static final String EMAIL = "dono@f03.test";
    private static final String PASSWORD = "Valid123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private FederatedIdentityService federatedIdentityService;

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM federated_identity WHERE account_id IN (SELECT id FROM app_user WHERE email = ?)",
                EMAIL);
        jdbc.update("DELETE FROM app_user WHERE email = ?", EMAIL);
        jdbc.update("DELETE FROM login_attempt WHERE email = ?", EMAIL);
    }

    private ResultActions body(String path) throws Exception {
        return mockMvc.perform(post(path).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + EMAIL + "\",\"password\":\"" + PASSWORD + "\"}"));
    }

    private UUID accountId() {
        return jdbc.queryForObject("SELECT id FROM app_user WHERE email = ?", UUID.class, EMAIL);
    }

    @Test
    void googleOwnerTakesOverAccountRegisteredByPasswordAndThePasswordStopsWorking() throws Exception {
        body("/auth/register").andExpect(status().isCreated());
        body("/auth/login").andExpect(status().isOk());
        UUID registered = accountId();
        String subject = "google-" + UUID.randomUUID();

        UUID linked = federatedIdentityService.resolve("google", subject, EMAIL, true);

        assertEquals(registered, linked);
        assertNull(jdbc.queryForObject("SELECT password_hash FROM app_user WHERE id = ?", String.class, linked));
        body("/auth/login").andExpect(status().isUnauthorized());
        assertEquals(linked, federatedIdentityService.resolve("google", subject, EMAIL, true));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM app_user WHERE email = ?", Integer.class, EMAIL));
    }
}
