package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Base64;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class CalendarTokenCipherTest {
    static final String KEY = Base64.getEncoder().encodeToString(new byte[32]);
    static final String OTHER_KEY = Base64.getEncoder().encodeToString("01234567890123456789012345678901".getBytes());

    @Test
    void roundTripsWithRandomIv() {
        CalendarTokenCipher cipher = new CalendarTokenCipher(KEY);
        String first = cipher.encrypt("refresh-token");
        assertNotEquals("refresh-token", first);
        assertNotEquals(first, cipher.encrypt("refresh-token"));
        assertEquals("refresh-token", cipher.decrypt(first));
    }

    @Test
    void differentKeyCannotDecrypt() {
        String stored = new CalendarTokenCipher(KEY).encrypt("refresh-token");
        assertThrows(IllegalStateException.class, () -> new CalendarTokenCipher(OTHER_KEY).decrypt(stored));
    }

    @Test
    void garbageCannotBeDecrypted() {
        CalendarTokenCipher cipher = new CalendarTokenCipher(KEY);
        assertThrows(IllegalStateException.class, () -> cipher.decrypt("not base64 !!"));
        assertThrows(IllegalStateException.class, () -> cipher.decrypt("AAAA"));
    }

    @Test
    void missingOrInvalidKeyIsNotConfigured() {
        assertTrue(new CalendarTokenCipher(KEY).isConfigured());
        assertFalse(new CalendarTokenCipher("").isConfigured());
        assertFalse(new CalendarTokenCipher("short").isConfigured());
        assertFalse(new CalendarTokenCipher(Base64.getEncoder().encodeToString(new byte[16])).isConfigured());
        assertThrows(IllegalStateException.class, () -> new CalendarTokenCipher("").encrypt("x"));
    }
}
