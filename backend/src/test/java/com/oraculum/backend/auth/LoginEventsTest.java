package com.oraculum.backend.auth;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

@Tag("unit")
class LoginEventsTest {
    @Test
    void failureToRecordNeverBreaksLogin() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.update(anyString(), any(Object[].class))).thenThrow(new IllegalStateException("db fora"));
        UserRepository users = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        JwtService jwt = mock(JwtService.class);
        UUID id = UUID.randomUUID();
        when(users.findByEmail("a@b.com")).thenReturn(Optional.of(new User(id, "a@b.com", "hash", null)));
        when(encoder.matches("Valid123!", "hash")).thenReturn(true);
        when(jwt.generateToken(id)).thenReturn("token");
        AuthService service = new AuthService(users, encoder, jwt, new AuthValidator(),
                mock(LoginAttemptService.class), AllowedEmails.allowAll(), new LoginEvents(jdbc));

        assertEquals("token", assertDoesNotThrow(() -> service.login("a@b.com", "Valid123!")));
    }

    @Test
    void recordsOneEventPerSuccessfulLoginAndNoneOnFailure() {
        LoginEvents events = mock(LoginEvents.class);
        UserRepository users = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        JwtService jwt = mock(JwtService.class);
        UUID id = UUID.randomUUID();
        when(users.findByEmail("a@b.com")).thenReturn(Optional.of(new User(id, "a@b.com", "hash", null)));
        when(encoder.matches("certa", "hash")).thenReturn(true);
        AuthService service = new AuthService(users, encoder, jwt, new AuthValidator(),
                mock(LoginAttemptService.class), AllowedEmails.allowAll(), events);

        try {
            service.login("a@b.com", "errada");
        } catch (IllegalArgumentException expected) {
            // login falho não grava evento
        }
        org.mockito.Mockito.verifyNoInteractions(events);
        service.login("a@b.com", "certa");
        verify(events).record(id);
    }
}
