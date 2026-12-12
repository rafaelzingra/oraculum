package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class ReceiptDescriptionTest {
    @Test
    void normalizesDescriptionsWithoutMergingDifferentTexts() {
        assertEquals("CAFE TORRADO 500G", ReceiptDescription.normalize("  café\u00A0torrado   500g ".replace("é", "e")));
        assertEquals("CAFÉ TORRADO", ReceiptDescription.normalize("café\ttorrado"));
        assertTrue(ReceiptDescription.isValidNormalized("A"));
        assertFalse(ReceiptDescription.isValidNormalized(""));
        assertFalse(ReceiptDescription.isValidNormalized("A".repeat(121)));
    }
}
