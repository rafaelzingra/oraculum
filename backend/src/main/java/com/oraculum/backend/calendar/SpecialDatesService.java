package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.i18n.Messages;
import com.oraculum.backend.member.FamilyMemberRepository;
import org.springframework.stereotype.Service;

/** Aniversários e feriados de um período: só leitura, sem Google e sem gravar nada. */
@Service
public class SpecialDatesService {
    static final String BIRTHDAY = "BIRTHDAY";
    static final String HOLIDAY = "HOLIDAY";

    private final FamilyRepository families;
    private final FamilyMemberRepository members;

    public SpecialDatesService(FamilyRepository families, FamilyMemberRepository members) {
        this.families = families;
        this.members = members;
    }

    /** Datas em {@code [from, to)} ordenadas por data, aniversários antes de feriados. */
    public List<CalendarDtos.SpecialDateResponse> between(UUID userId, LocalDate from, LocalDate to) {
        Family family = families.findByUserId(userId).orElseThrow(CalendarException::noFamily);
        var people = members.findByFamilyId(family.id()).stream()
                .map(member -> new Birthdays.Person(member.name(), member.birthDate())).toList();
        List<CalendarDtos.SpecialDateResponse> birthdays = Birthdays.between(people, from, to).stream()
                .map(b -> new CalendarDtos.SpecialDateResponse(b.date().toString(), BIRTHDAY,
                        Messages.text("birthday.title", b.name(), b.age()), "")).toList();
        List<CalendarDtos.SpecialDateResponse> holidays = BrazilianHolidays.between(from, to).stream()
                .map(h -> new CalendarDtos.SpecialDateResponse(h.date().toString(), HOLIDAY, Messages.text(h.key()), h.emoji())).toList();
        List<CalendarDtos.SpecialDateResponse> result = new ArrayList<>(birthdays.size() + holidays.size());
        int b = 0;
        int h = 0;
        while (b < birthdays.size() || h < holidays.size()) {
            boolean takeBirthday = h >= holidays.size()
                    || (b < birthdays.size() && birthdays.get(b).date().compareTo(holidays.get(h).date()) <= 0);
            result.add(takeBirthday ? birthdays.get(b++) : holidays.get(h++));
        }
        return result;
    }
}
