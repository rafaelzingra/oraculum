package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class BirthdaysTest {
    private static Birthdays.Person person(String name, String birth) {
        return new Birthdays.Person(name, birth == null ? null : LocalDate.parse(birth));
    }

    @Test
    void turnsIsYearMinusBirthYear() {
        var result = Birthdays.between(List.of(person("Ana", "2018-03-05")),
                LocalDate.of(2026, 3, 1), LocalDate.of(2026, 4, 1));
        assertEquals(List.of(new Birthdays.Birthday(LocalDate.of(2026, 3, 5), "Ana's birthday (turns 8)")), result);
    }

    @Test
    void skipsTheBirthYearAndMembersWithoutDate() {
        assertTrue(Birthdays.between(List.of(person("Ana", "2026-03-05"), person("Bia", null)),
                LocalDate.of(2026, 3, 1), LocalDate.of(2026, 4, 1)).isEmpty());
    }

    @Test
    void february29FallsOnThe28thInCommonYears() {
        var common = Birthdays.between(List.of(person("Leo", "2020-02-29")),
                LocalDate.of(2027, 2, 1), LocalDate.of(2027, 3, 1));
        assertEquals(LocalDate.of(2027, 2, 28), common.get(0).date());
        var leap = Birthdays.between(List.of(person("Leo", "2020-02-29")),
                LocalDate.of(2028, 2, 1), LocalDate.of(2028, 3, 1));
        assertEquals(LocalDate.of(2028, 2, 29), leap.get(0).date());
        assertEquals("Leo's birthday (turns 8)", leap.get(0).title());
    }

    @Test
    void rangeCrossingTheYearAndOrdering() {
        var result = Birthdays.between(List.of(person("Zoe", "2000-01-01"), person("Ana", "2000-01-01"),
                        person("Bia", "2010-12-31")),
                LocalDate.of(2026, 12, 30), LocalDate.of(2027, 1, 3));
        assertEquals(List.of("Bia's birthday (turns 16)", "Ana's birthday (turns 27)", "Zoe's birthday (turns 27)"),
                result.stream().map(Birthdays.Birthday::title).toList());
    }
}
