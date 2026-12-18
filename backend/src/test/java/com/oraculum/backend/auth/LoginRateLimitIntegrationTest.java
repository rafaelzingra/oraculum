package com.oraculum.backend.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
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
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

/** Feature 024: 5 falhas por e-mail em 15 minutos bloqueiam o login com 429. */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class LoginRateLimitIntegrationTest {
    private static final String PASSWORD = "Valid123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private AuthService authService;
    @MockitoSpyBean private PasswordEncoder passwordEncoder;

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM app_user WHERE email LIKE '%@limit.test'");
        jdbc.update("DELETE FROM login_attempt WHERE email LIKE '%@limit.test'");
    }

    private String account() {
        String email = UUID.randomUUID() + "@limit.test";
        authService.register(email, PASSWORD);
        return email;
    }

    private org.springframework.test.web.servlet.ResultActions login(String email, String password) throws Exception {
        return mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }

    private void fail(String email, int times) throws Exception {
        for (int i = 0; i < times; i++) {
            login(email, "wrong").andExpect(status().isUnauthorized());
        }
    }

    private int failures(String email) {
        return jdbc.queryForObject("SELECT COALESCE(MAX(failures), 0) FROM login_attempt WHERE email = ?",
                Integer.class, email);
    }

    @Test
    void fiveFailuresBlockEvenWithTheRightPasswordWithoutCheckingIt() throws Exception {
        String email = account();
        fail(email, 5);
        assertEquals(5, failures(email));
        clearInvocations(passwordEncoder);

        login(email, PASSWORD).andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value("Muitas tentativas de login. Tente novamente em 15 minutos."));
        verify(passwordEncoder, never()).matches(any(), any());
    }

    @Test
    void successResetsTheCounter() throws Exception {
        String email = account();
        fail(email, 4);
        login(email, PASSWORD).andExpect(status().isOk());
        assertEquals(0, failures(email));
        fail(email, 4);
        login(email, PASSWORD).andExpect(status().isOk());
    }

    @Test
    void expiredWindowRestarts() throws Exception {
        String email = account();
        fail(email, 5);
        jdbc.update("UPDATE login_attempt SET window_start = now() - interval '16 minutes' WHERE email = ?", email);
        login(email, PASSWORD).andExpect(status().isOk());
        fail(email, 1);
        assertEquals(1, failures(email));
    }

    @Test
    void emailsAreIndependentAndCaseInsensitive() throws Exception {
        String blocked = account();
        String other = account();
        fail(blocked.toUpperCase(), 5);
        login(blocked, PASSWORD).andExpect(status().isTooManyRequests());
        login(other, PASSWORD).andExpect(status().isOk());
    }

    @Test
    void failureOfANewEmailRemovesExpiredRowsOnly() throws Exception {
        String expired = UUID.randomUUID() + "@limit.test";
        String current = UUID.randomUUID() + "@limit.test";
        jdbc.update("INSERT INTO login_attempt VALUES (?, 3, now() - interval '20 minutes')", expired);
        jdbc.update("INSERT INTO login_attempt VALUES (?, 3, now() - interval '2 minutes')", current);

        fail(UUID.randomUUID() + "@limit.test", 1);

        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM login_attempt WHERE email = ?", Integer.class, expired));
        assertEquals(3, failures(current));
    }
}
