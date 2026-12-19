package com.oraculum.backend.auth;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Lista de acesso (uso pessoal): só os e-mails do secret ALLOWED_EMAILS têm conta. */
@Tag("unit")
class AllowedEmailsTest {
    private static final String LIST = "[\"dono@exemplo.com\", \" Outra@Exemplo.com \"]";

    @Test
    void emptyListAllowsEveryone() {
        assertTrue(new AllowedEmails("").isAllowed("qualquer@exemplo.com"));
    }

    @Test
    void comparesIgnoringCaseAndSpaces() {
        AllowedEmails allowed = new AllowedEmails(LIST);
        assertTrue(allowed.isAllowed("DONO@exemplo.com"));
        assertTrue(allowed.isAllowed("outra@exemplo.com"));
        assertFalse(allowed.isAllowed("hacker@exemplo.com"));
        assertFalse(allowed.isAllowed(null));
    }

    @Test
    void rejectsInvalidOrEmptyJson() {
        assertThrows(IllegalStateException.class, () -> new AllowedEmails("dono@exemplo.com"));
        assertThrows(IllegalStateException.class, () -> new AllowedEmails("[]"));
    }

    @Test
    void registerRefusesEmailOutsideList() {
        UserRepository users = mock(UserRepository.class);
        AuthService service = new AuthService(users, mock(PasswordEncoder.class), mock(JwtService.class),
                new AuthValidator(), mock(LoginAttemptService.class), new AllowedEmails(LIST));

        assertThrows(AccessNotAllowedException.class, () -> service.register("hacker@exemplo.com", "Valid123!"));
        verify(users, never()).create(any(), any(), any());
    }

    @Test
    void loginRefusesExistingAccountOutsideListWithInvalidCredentials() {
        UserRepository users = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        JwtService jwt = mock(JwtService.class);
        User user = new User(UUID.randomUUID(), "hacker@exemplo.com", "hash", null);
        when(users.findByEmail("hacker@exemplo.com")).thenReturn(Optional.of(user));
        when(encoder.matches("Valid123!", "hash")).thenReturn(true);
        AuthService service = new AuthService(users, encoder, jwt, new AuthValidator(),
                mock(LoginAttemptService.class), new AllowedEmails(LIST));

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.login("hacker@exemplo.com", "Valid123!"));
        assertFalse(error instanceof AccessNotAllowedException);
        verify(jwt, never()).generateToken(any());
    }
}
