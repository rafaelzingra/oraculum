package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = "calendar.token-key=" + CalendarIntegrationSupport.KEY)
@AutoConfigureMockMvc
@Import(TestCalendarConfiguration.class)
@Tag("integration")
class CalendarNoteIntegrationTest extends CalendarIntegrationSupport {
    private static final String NOTE = URL + "/special-dates/note";

    private UUID member(UUID familyId, String birthDate) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO family_member (id, family_id, name, birth_date) VALUES (?, ?, ?, ?::date)", id,
                familyId, "Ana", birthDate);
        return id;
    }

    private MockHttpServletRequestBuilder save(UUID who, String date, String kind, String ref, String note) {
        String body = "{\"date\":\"%s\",\"kind\":\"%s\",\"ref\":\"%s\",\"note\":\"%s\"}".formatted(date, kind, ref,
                note);
        return as(who, put(NOTE)).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private int count() {
        return jdbc.queryForObject("SELECT count(*) FROM calendar_date_note WHERE family_id IN (?, ?)",
                Integer.class, family, otherFamily);
    }

    @AfterEach
    void clean() {
        jdbc.update("DELETE FROM calendar_date_note WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM family_member WHERE family_id IN (?, ?)", family, otherFamily);
    }

    @Test
    void holidayNoteIsSavedTrimmedUpdatedAndSharedWithTheFamily() throws Exception {
        mockMvc.perform(save(user, "2026-12-25", "HOLIDAY", "holiday.christmas", "  Ceia na vó  "))
                .andExpect(status().isOk()).andExpect(jsonPath("$.note").value("Ceia na vó"))
                .andExpect(jsonPath("$.ref").value("holiday.christmas"));
        mockMvc.perform(save(user, "2026-12-25", "HOLIDAY", "holiday.christmas", "Ceia em casa"))
                .andExpect(status().isOk());
        assertEquals(1, count());
        mockMvc.perform(as(user, get(URL + "/special-dates").param("from", "2026-12-20").param("to", "2027-01-10")))
                .andExpect(jsonPath("$[0].ref").value("holiday.christmas"))
                .andExpect(jsonPath("$[0].note").value("Ceia em casa"))
                .andExpect(jsonPath("$[1].note").value(""));
    }

    @Test
    void otherYearHasNoNote() throws Exception {
        mockMvc.perform(save(user, "2026-12-25", "HOLIDAY", "holiday.christmas", "x")).andExpect(status().isOk());
        mockMvc.perform(as(user, get(URL + "/special-dates").param("from", "2027-12-20").param("to", "2027-12-31")))
                .andExpect(jsonPath("$[0].note").value(""));
    }

    @Test
    void emptyNoteDeletes() throws Exception {
        UUID ana = member(family, "2018-12-25");
        mockMvc.perform(save(user, "2026-12-25", "BIRTHDAY", ana.toString(), "Bolo")).andExpect(status().isOk());
        assertEquals(1, count());
        mockMvc.perform(save(user, "2026-12-25", "BIRTHDAY", ana.toString(), "   ")).andExpect(status().isOk())
                .andExpect(jsonPath("$.note").value(""));
        assertEquals(0, count());
    }

    @Test
    void limitIs500Characters() throws Exception {
        mockMvc.perform(save(user, "2026-12-25", "HOLIDAY", "holiday.christmas", "a".repeat(500)))
                .andExpect(status().isOk());
        mockMvc.perform(save(user, "2026-12-25", "HOLIDAY", "holiday.christmas", "a".repeat(501)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsNonexistentSpecialDatesAndOtherFamilies() throws Exception {
        UUID stranger = member(otherFamily, "2000-12-25");
        mockMvc.perform(save(user, "2026-12-24", "HOLIDAY", "holiday.christmas", "x"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(save(user, "2026-12-25", "BIRTHDAY", stranger.toString(), "x"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(save(user, "2026-12-25", "BIRTHDAY", "nao-uuid", "x")).andExpect(status().isBadRequest());
        mockMvc.perform(save(user, "2026-12-25", "OTHER", "holiday.christmas", "x"))
                .andExpect(status().isBadRequest());
        assertEquals(0, count());
    }

    @Test
    void deletingTheMemberDeletesTheNote() throws Exception {
        UUID ana = member(family, "2018-12-25");
        mockMvc.perform(save(user, "2026-12-25", "BIRTHDAY", ana.toString(), "Bolo")).andExpect(status().isOk());
        jdbc.update("DELETE FROM family_member WHERE id = ?", ana);
        assertEquals(0, count());
    }

    @Test
    void withoutCookieIsUnauthorized() throws Exception {
        mockMvc.perform(put(NOTE).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }
}
