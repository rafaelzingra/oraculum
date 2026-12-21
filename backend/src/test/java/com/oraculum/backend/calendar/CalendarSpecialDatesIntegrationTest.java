package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = "calendar.token-key=" + CalendarIntegrationSupport.KEY)
@AutoConfigureMockMvc
@Import(TestCalendarConfiguration.class)
@Tag("integration")
class CalendarSpecialDatesIntegrationTest extends CalendarIntegrationSupport {
    private static final String SPECIAL = URL + "/special-dates";

    private MockHttpServletRequestBuilder list(String from, String to) {
        return get(SPECIAL).param("from", from).param("to", to);
    }

    private void member(UUID familyId, String name, String birthDate) {
        jdbc.update("INSERT INTO family_member (id, family_id, name, birth_date) VALUES (?, ?, ?, ?::date)",
                UUID.randomUUID(), familyId, name, birthDate);
    }

    @AfterEach
    void cleanMembers() {
        jdbc.update("DELETE FROM family_member WHERE family_id IN (?, ?)", family, otherFamily);
    }

    @Test
    void listsBirthdaysBeforeHolidaysOfTheSameDayWithoutConnectionOrGoogle() throws Exception {
        member(family, "Ana", "2018-12-25");
        member(family, "Bia", "2010-12-20");
        member(family, "Sem data", null);
        member(otherFamily, "Estranha", "2000-12-25");
        google.calls.clear();

        mockMvc.perform(as(user, list("2026-12-01", "2027-01-10"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].date").value("2026-12-20"))
                .andExpect(jsonPath("$[0].kind").value("BIRTHDAY"))
                .andExpect(jsonPath("$[0].title").value("Aniversário de Bia (16 anos)"))
                .andExpect(jsonPath("$[0].emoji").value("")).andExpect(jsonPath("$[2].emoji").value("🎄"))
                .andExpect(jsonPath("$[3].emoji").value("🎆"))
                .andExpect(jsonPath("$[1].kind").value("BIRTHDAY"))
                .andExpect(jsonPath("$[1].title").value("Aniversário de Ana (8 anos)"))
                .andExpect(jsonPath("$[2].kind").value("HOLIDAY"))
                .andExpect(jsonPath("$[2].title").value("Natal"))
                .andExpect(jsonPath("$[3].date").value("2027-01-01"))
                .andExpect(jsonPath("$[3].title").value("Confraternização Universal"));
        assertEquals(0, google.calls.size());
    }

    @Test
    void titlesFollowAcceptLanguage() throws Exception {
        member(family, "Ana", "2018-12-25");

        mockMvc.perform(as(user, list("2026-12-01", "2027-01-10")).header("Accept-Language", "en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Ana's birthday (turns 8)"))
                .andExpect(jsonPath("$[1].title").value("Christmas Day"))
                .andExpect(jsonPath("$[2].title").value("New Year's Day"));
        mockMvc.perform(as(user, list("2026-12-01", "2027-01-10")).header("Accept-Language", "fr"))
                .andExpect(jsonPath("$[1].title").value("Natal"));
    }

    @Test
    void storesNothing() throws Exception {
        member(family, "Ana", "2018-12-25");
        List<String> tablesBefore = jdbc.queryForList(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() ORDER BY 1",
                String.class);
        int membersBefore = jdbc.queryForObject("SELECT count(*) FROM family_member", Integer.class);
        mockMvc.perform(as(user, list("2026-12-01", "2027-01-10"))).andExpect(status().isOk());
        assertEquals(tablesBefore, jdbc.queryForList(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() ORDER BY 1",
                String.class));
        assertEquals(membersBefore, jdbc.queryForObject("SELECT count(*) FROM family_member", Integer.class));
    }

    @Test
    void invalidRangesAreBadRequest() throws Exception {
        mockMvc.perform(as(user, get(SPECIAL))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, list("2026-12-01", "bad"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, list("2026-12-10", "2026-12-10"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, list("2026-12-10", "2026-12-01"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, list("2026-12-01", "2027-01-13"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, list("2026-12-01", "2027-01-12"))).andExpect(status().isOk());
    }

    @Test
    void withoutCookieIsUnauthorized() throws Exception {
        mockMvc.perform(list("2026-12-01", "2026-12-31")).andExpect(status().isUnauthorized());
    }
}
