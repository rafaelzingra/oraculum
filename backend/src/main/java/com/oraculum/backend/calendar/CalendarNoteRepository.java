package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Anotações da família em datas especiais. Tudo filtrado por {@code family_id}. */
@Repository
public class CalendarNoteRepository {
    /** {@code ref} é o id do membro (aniversário) ou a chave do feriado. */
    public record Note(LocalDate date, String kind, String ref, String note) {
    }

    private final JdbcTemplate jdbc;

    public CalendarNoteRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Anotações da família em {@code [from, to)}. */
    public List<Note> between(UUID familyId, LocalDate from, LocalDate to) {
        return jdbc.query("""
                SELECT date, member_id, holiday_key, note FROM calendar_date_note
                WHERE family_id = ? AND date >= ? AND date < ?
                """, (rs, row) -> {
            UUID member = rs.getObject("member_id", UUID.class);
            return new Note(rs.getObject("date", LocalDate.class), member == null ? SpecialDatesService.HOLIDAY
                    : SpecialDatesService.BIRTHDAY, member == null ? rs.getString("holiday_key") : member.toString(),
                    rs.getString("note"));
        }, familyId, from, to);
    }

    public void save(UUID familyId, LocalDate date, String kind, String ref, String note) {
        boolean birthday = SpecialDatesService.BIRTHDAY.equals(kind);
        String column = birthday ? "member_id" : "holiday_key";
        Object value = birthday ? UUID.fromString(ref) : ref;
        jdbc.update("INSERT INTO calendar_date_note (id, family_id, date, " + column + ", note, updated_at) "
                + "VALUES (?, ?, ?, ?, ?, now()) ON CONFLICT (family_id, date, " + column + ") WHERE " + column
                + " IS NOT NULL DO UPDATE SET note = EXCLUDED.note, updated_at = now()",
                UUID.randomUUID(), familyId, date, value, note);
    }

    public void delete(UUID familyId, LocalDate date, String kind, String ref) {
        boolean birthday = SpecialDatesService.BIRTHDAY.equals(kind);
        jdbc.update("DELETE FROM calendar_date_note WHERE family_id = ? AND date = ? AND "
                + (birthday ? "member_id" : "holiday_key") + " = ?",
                familyId, date, birthday ? UUID.fromString(ref) : ref);
    }
}
