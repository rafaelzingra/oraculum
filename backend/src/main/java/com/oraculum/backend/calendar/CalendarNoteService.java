package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.member.FamilyMemberRepository;
import org.springframework.stereotype.Service;

/** Grava ou apaga a anotação da família numa data especial real (aniversário de membro ou feriado do dia). */
@Service
public class CalendarNoteService {
    static final int MAX_LENGTH = 500;
    private static final String INVALID = "calendar.note_invalid";

    private final FamilyRepository families;
    private final FamilyMemberRepository members;
    private final CalendarNoteRepository notes;

    public CalendarNoteService(FamilyRepository families, FamilyMemberRepository members,
                               CalendarNoteRepository notes) {
        this.families = families;
        this.members = members;
        this.notes = notes;
    }

    public CalendarDtos.NoteResponse save(UUID userId, LocalDate date, String kind, String ref, String note) {
        Family family = families.findByUserId(userId).orElseThrow(CalendarException::noFamily);
        String text = note == null ? "" : note.strip();
        if (date == null || kind == null || ref == null || text.length() > MAX_LENGTH
                || !isSpecialDate(family.id(), date, kind, ref)) {
            throw CalendarException.invalid(INVALID);
        }
        if (text.isEmpty()) {
            notes.delete(family.id(), date, kind, ref);
        } else {
            notes.save(family.id(), date, kind, ref, text);
        }
        return new CalendarDtos.NoteResponse(date.toString(), kind, ref, text);
    }

    private boolean isSpecialDate(UUID familyId, LocalDate date, String kind, String ref) {
        LocalDate next = date.plusDays(1);
        if (SpecialDatesService.HOLIDAY.equals(kind)) {
            return BrazilianHolidays.between(date, next).stream().anyMatch(h -> h.key().equals(ref));
        }
        if (!SpecialDatesService.BIRTHDAY.equals(kind)) {
            return false;
        }
        List<Birthdays.Person> people = members.findByFamilyId(familyId).stream()
                .map(m -> new Birthdays.Person(m.id(), m.name(), m.birthDate())).toList();
        return Birthdays.between(people, date, next).stream().anyMatch(b -> b.memberId().toString().equals(ref));
    }
}
