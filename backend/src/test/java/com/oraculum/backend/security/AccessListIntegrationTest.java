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
import org.springframework.test.web.servlet.ResultActions;

/**
 * Feature 056, item 3: com a lista de acesso ligada, cadastro e login pela API recusam e-mail fora dela,
 * inclusive variações ({@code +alias}, outro domínio). Federado e convite têm testes próprios
 * (FederatedIdentityServiceTest; convite exige sessão, que só nasce de login ou federado).
 */
@SpringBootTest(properties = "auth.allowed-emails=[\"dono@lista.test\"]")
@AutoConfigureMockMvc
@Tag("integration")
class AccessListIntegrationTest {
    private static final String PASSWORD = "Valid123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private PasswordEncoder passwordEncoder;

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM app_user WHERE email LIKE '%@lista.test'");
        jdbc.update("DELETE FROM login_attempt WHERE email LIKE '%@lista.test'");
    }

    private ResultActions body(String path, String email) throws Exception {
        return mockMvc.perform(post(path).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}"));
    }

    private int accounts(String like) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM app_user WHERE email LIKE ?", Integer.class, like);
    }

    @Test
    void registerRefusesEveryEmailOutsideTheListWithoutCreatingAccounts() throws Exception {
        for (String email : new String[] {"outro@lista.test", "dono+extra@lista.test", "dono@lista.test.evil",
                "dono@outra.test"}) {
            body("/auth/register", email).andExpect(status().isForbidden());
        }
        assertEquals(0, accounts("%@lista.test"));
        assertEquals(0, accounts("%@outra.test"));
    }

    @Test
    void registerAcceptsTheListedEmailIgnoringCaseAndSpaces() throws Exception {
        body("/auth/register", "  DONO@Lista.test ").andExpect(status().isCreated());
        assertEquals(1, accounts("dono@lista.test"));
    }

    @Test
    void loginRefusesAnExistingAccountOutsideTheListEvenWithTheRightPassword() throws Exception {
        String email = UUID.randomUUID() + "@lista.test";
        jdbc.update("INSERT INTO app_user (id, email, password_hash) VALUES (?, ?, ?)", UUID.randomUUID(), email,
                passwordEncoder.encode(PASSWORD));
        body("/auth/login", email).andExpect(status().isUnauthorized());
        body("/auth/login", email.toUpperCase()).andExpect(status().isUnauthorized());
    }
}
