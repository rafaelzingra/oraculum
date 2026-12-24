package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

/** Aniversários dos membros em um intervalo. Regra pura, sem acesso a dados. */
final class Birthdays {
    record Person(UUID memberId, String name, LocalDate birthDate) {
    }

    record Birthday(UUID memberId, LocalDate date, String name, int age) {
    }

    private Birthdays() {
    }

    /**
     * Aniversários em {@code [from, to)}, por data e nome. 29/02 cai em 28/02 em ano não bissexto; o primeiro
     * aniversário é no ano seguinte ao do nascimento.
     */
    static List<Birthday> between(List<Person> people, LocalDate from, LocalDate to) {
        List<Birthday> result = new ArrayList<>();
        for (Person person : people) {
            if (person.birthDate() == null) {
                continue;
            }
            LocalDate birth = person.birthDate();
            for (int year = Math.max(from.getYear(), birth.getYear() + 1); year <= to.minusDays(1).getYear(); year++) {
                LocalDate date = anniversary(birth, year);
                if (!date.isBefore(from) && date.isBefore(to)) {
                    result.add(new Birthday(person.memberId(), date, person.name(), year - birth.getYear()));
                }
            }
        }
        result.sort(Comparator.comparing(Birthday::date).thenComparing(Birthday::name));
        return result;
    }

    static LocalDate anniversary(LocalDate birth, int year) {
        if (birth.getMonthValue() == 2 && birth.getDayOfMonth() == 29 && !java.time.Year.isLeap(year)) {
            return LocalDate.of(year, 2, 28);
        }
        return LocalDate.of(year, birth.getMonthValue(), birth.getDayOfMonth());
    }
}
