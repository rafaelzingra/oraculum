package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class BrazilianHolidaysTest {
    /** SC-003: Páscoa conhecida de 2024 a 2030. */
    private static final Map<Integer, LocalDate> EASTER = Map.of(
            2024, LocalDate.of(2024, 3, 31), 2025, LocalDate.of(2025, 4, 20),
            2026, LocalDate.of(2026, 4, 5), 2027, LocalDate.of(2027, 3, 28),
            2028, LocalDate.of(2028, 4, 16), 2029, LocalDate.of(2029, 4, 1),
            2030, LocalDate.of(2030, 4, 21));

    @Test
    void goodFridayIsTwoDaysBeforeEasterFrom2024To2030() {
        for (var entry : EASTER.entrySet()) {
            assertEquals(entry.getValue(), BrazilianHolidays.easter(entry.getKey()));
            var holidays = BrazilianHolidays.ofYear(entry.getKey());
            assertTrue(holidays.contains(new BrazilianHolidays.Holiday(entry.getValue().minusDays(2), "holiday.good_friday", "✝️")));
        }
    }

    @Test
    void listsTenHolidaysWithBlackConsciousnessOnlyFrom2024() {
        assertEquals(10, BrazilianHolidays.ofYear(2024).size());
        assertEquals(9, BrazilianHolidays.ofYear(2023).size());
        assertFalse(BrazilianHolidays.ofYear(2023).stream().anyMatch(h -> h.date().equals(LocalDate.of(2023, 11, 20))));
        assertTrue(BrazilianHolidays.ofYear(2026).stream().anyMatch(h -> h.date().equals(LocalDate.of(2026, 11, 20))
                && h.key().equals("holiday.black_consciousness")));
    }

    @Test
    void usesTheContractTitles() {
        var messages = new org.springframework.context.support.ResourceBundleMessageSource();
        messages.setBasename("messages");
        messages.setDefaultEncoding("UTF-8");
        List<String> titles = BrazilianHolidays.ofYear(2025).stream()
                .map(h -> messages.getMessage(h.key(), null, java.util.Locale.ENGLISH)).toList();
        assertEquals(List.of("New Year's Day", "Good Friday", "Tiradentes' Day", "Labour Day", "Independence Day",
                "Our Lady of Aparecida", "All Souls' Day", "Republic Day", "Black Consciousness Day",
                "Christmas Day"), titles);
    }

    @Test
    void rangeIsHalfOpenAndCrossesTheYear() {
        var holidays = BrazilianHolidays.between(LocalDate.of(2026, 12, 25), LocalDate.of(2027, 1, 2));
        assertEquals(List.of(LocalDate.of(2026, 12, 25), LocalDate.of(2027, 1, 1)),
                holidays.stream().map(BrazilianHolidays.Holiday::date).toList());
        assertTrue(BrazilianHolidays.between(LocalDate.of(2026, 12, 20), LocalDate.of(2026, 12, 25)).isEmpty());
    }

    @Test
    void everyHolidayHasItsEmojiAndUnknownKeysGetTheGenericOne() {
        Map<String, String> byKey = new java.util.HashMap<>();
        BrazilianHolidays.ofYear(2026).forEach(h -> byKey.put(h.key(), h.emoji()));
        assertEquals("🎆", byKey.get("holiday.new_year"));
        assertEquals("✝️", byKey.get("holiday.good_friday"));
        assertEquals("🕯️", byKey.get("holiday.all_souls"));
        assertEquals("✊", byKey.get("holiday.black_consciousness"));
        assertEquals("🎄", byKey.get("holiday.christmas"));
        assertEquals(10, byKey.size());
        assertEquals("🎉", BrazilianHolidays.emojiFor("holiday.unknown"));
    }
}
