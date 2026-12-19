package com.oraculum.backend.auth;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class AdminEmailsTest {
    @Test
    void emptyMeansEveryone() {
        assertTrue(new AdminEmails("").isAdmin("dono@exemplo.com"));
        assertTrue(new AdminEmails("[]").isAdmin("dono@exemplo.com"));
        assertTrue(new AdminEmails(null).isAdmin("dono@exemplo.com"));
    }

    @Test
    void matchesIgnoringCaseAndSpaces() {
        AdminEmails admins = new AdminEmails("[\"Dono@Exemplo.com\"]");
        assertTrue(admins.isAdmin("  dono@exemplo.com "));
        assertFalse(admins.isAdmin("outro@exemplo.com"));
        assertFalse(admins.isAdmin(null));
    }

    @Test
    void rejectsInvalidJson() {
        assertThrows(IllegalStateException.class, () -> new AdminEmails("dono@exemplo.com"));
    }
}
