package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Optional;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class GtinTest {
    @Test
    void normalizesValidCodesTo14Digits() {
        assertEquals(Optional.of("07890000000017"), Gtin.normalize("7890000000017"));
        assertEquals(Optional.of("07890000000017"), Gtin.normalize(" 7890000000017 "));
        assertEquals(Optional.of("07890000000017"), Gtin.normalize("07890000000017"));
        assertEquals(Optional.of("00000096385074"), Gtin.normalize("96385074"));
        assertEquals(Optional.of("00123456789906"), Gtin.normalize("123456789906"));
        assertEquals(Optional.of("12345678901231"), Gtin.normalize("12345678901231"));
    }

    @Test
    void rejectsInvalidCodes() {
        assertTrue(Gtin.normalize("7890000000018").isEmpty());
        assertTrue(Gtin.normalize("2000000000022").isEmpty());
        assertTrue(Gtin.normalize("20000008").isEmpty());
        assertTrue(Gtin.normalize("00000000000000").isEmpty());
        assertTrue(Gtin.normalize("ABC").isEmpty());
        assertTrue(Gtin.normalize("789000000001A").isEmpty());
        assertTrue(Gtin.normalize("78900000001").isEmpty());
        assertTrue(Gtin.normalize("").isEmpty());
        assertTrue(Gtin.normalize(null).isEmpty());
    }
}
