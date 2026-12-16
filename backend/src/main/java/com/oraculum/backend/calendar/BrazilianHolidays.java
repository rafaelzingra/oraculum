package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Feriados nacionais do Brasil usados no calendário (lista curta e fixa, sem estado). */
final class BrazilianHolidays {
    private static final int BLACK_CONSCIOUSNESS_FROM_YEAR = 2024;

    record Holiday(LocalDate date, String key) {
    }

    private BrazilianHolidays() {
    }

    /** Feriados em {@code [from, to)}, ordenados por data. */
    static List<Holiday> between(LocalDate from, LocalDate to) {
        List<Holiday> result = new ArrayList<>();
        for (int year = from.getYear(); year <= to.minusDays(1).getYear(); year++) {
            for (Holiday holiday : ofYear(year)) {
                if (!holiday.date().isBefore(from) && holiday.date().isBefore(to)) {
                    result.add(holiday);
                }
            }
        }
        result.sort(Comparator.comparing(Holiday::date));
        return result;
    }

    static List<Holiday> ofYear(int year) {
        List<Holiday> holidays = new ArrayList<>();
        holidays.add(new Holiday(LocalDate.of(year, 1, 1), "holiday.new_year"));
        holidays.add(new Holiday(easter(year).minusDays(2), "holiday.good_friday"));
        holidays.add(new Holiday(LocalDate.of(year, 4, 21), "holiday.tiradentes"));
        holidays.add(new Holiday(LocalDate.of(year, 5, 1), "holiday.labour_day"));
        holidays.add(new Holiday(LocalDate.of(year, 9, 7), "holiday.independence_day"));
        holidays.add(new Holiday(LocalDate.of(year, 10, 12), "holiday.aparecida"));
        holidays.add(new Holiday(LocalDate.of(year, 11, 2), "holiday.all_souls"));
        holidays.add(new Holiday(LocalDate.of(year, 11, 15), "holiday.republic_day"));
        if (year >= BLACK_CONSCIOUSNESS_FROM_YEAR) {
            holidays.add(new Holiday(LocalDate.of(year, 11, 20), "holiday.black_consciousness"));
        }
        holidays.add(new Holiday(LocalDate.of(year, 12, 25), "holiday.christmas"));
        holidays.sort(Comparator.comparing(Holiday::date));
        return holidays;
    }

    /** Páscoa gregoriana (algoritmo anônimo de Meeus/Jones/Butcher). */
    static LocalDate easter(int year) {
        int a = year % 19;
        int b = year / 100;
        int c = year % 100;
        int d = b / 4;
        int e = b % 4;
        int f = (b + 8) / 25;
        int g = (b - f + 1) / 3;
        int h = (19 * a + b - d - g + 15) % 30;
        int i = c / 4;
        int k = c % 4;
        int l = (32 + 2 * e + 2 * i - h - k) % 7;
        int m = (a + 11 * h + 22 * l) / 451;
        int month = (h + l - 7 * m + 114) / 31;
        int day = (h + l - 7 * m + 114) % 31 + 1;
        return LocalDate.of(year, month, day);
    }
}
