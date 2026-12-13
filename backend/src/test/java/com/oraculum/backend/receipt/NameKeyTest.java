package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class NameKeyTest {
    @Test
    void ignoresAccentsCaseAndRepeatedSpaces() {
        assertEquals("cafe torrado", NameKey.of("  Café   TORRADO "));
        assertEquals(NameKey.of("Feijão"), NameKey.of("feijao"));
        assertEquals("a b", NameKey.of("A \tB"));
        assertEquals("", NameKey.of(null));
    }

    @Test
    void keepsDifferentNamesApart() {
        assertNotEquals(NameKey.of("Arroz"), NameKey.of("Arroz integral"));
        assertNotEquals(NameKey.of("Leite"), NameKey.of("Leites"));
    }
}
