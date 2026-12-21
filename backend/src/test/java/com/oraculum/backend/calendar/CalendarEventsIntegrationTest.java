package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;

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
class CalendarEventsIntegrationTest extends CalendarIntegrationSupport {
    private static final String EVENTS = URL + "/events";

    private MockHttpServletRequestBuilder list(String from, String to) {
        return get(EVENTS).param("from", from).param("to", to);
    }

    @Test
    void listsEventsWithExactlyOneGoogleCallAndStoresNothing() throws Exception {
        connectAs(user, family);
        google.calls.clear();
        google.events = List.of(
                new GoogleCalendarClient.CalendarEvent("e1", "Dentist", false, "2026-12-15T10:00:00-03:00",
                        "2026-12-15T11:00:00-03:00", "Bring the card", true, "💉"),
                new GoogleCalendarClient.CalendarEvent("e2", "Trip", true, "2026-12-20", "2026-12-23", "", false, ""));
        List<String> tablesBefore = jdbc.queryForList(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() ORDER BY 1",
                String.class);

        mockMvc.perform(as(user, list("2026-11-29", "2027-01-10"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2)).andExpect(jsonPath("$[0].id").value("e1"))
                .andExpect(jsonPath("$[0].title").value("Dentist")).andExpect(jsonPath("$[0].allDay").value(false))
                .andExpect(jsonPath("$[0].start").value("2026-12-15T10:00:00-03:00"))
                .andExpect(jsonPath("$[1].allDay").value(true)).andExpect(jsonPath("$[1].start").value("2026-12-20"))
                .andExpect(jsonPath("$[1].end").value("2026-12-23"))
                .andExpect(jsonPath("$[0].description").value("Bring the card"))
                .andExpect(jsonPath("$[0].done").value(true)).andExpect(jsonPath("$[1].description").value(""))
                .andExpect(jsonPath("$[1].done").value(false)).andExpect(jsonPath("$[0].emoji").value("💉"))
                .andExpect(jsonPath("$[1].emoji").value(""));

        assertEquals(1, google.count("events.list"));
        assertEquals(1, google.count("refresh"));
        assertEquals(LocalDate.parse("2026-11-29"), google.lastFrom);
        assertEquals(LocalDate.parse("2027-01-10"), google.lastTo);
        assertEquals(tablesBefore, jdbc.queryForList(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() ORDER BY 1",
                String.class));
        assertFalse(tablesBefore.stream().anyMatch(name -> name.contains("event") && !name.equals("login_event")));
    }

    @Test
    void invalidRangesAreBadRequestWithoutCallingGoogle() throws Exception {
        connectAs(user, family);
        google.calls.clear();
        mockMvc.perform(as(user, get(EVENTS))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, list("2026-12-01", "bad"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, list("2026-12-10", "2026-12-10"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, list("2026-12-10", "2026-12-01"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, list("2026-12-01", "2027-01-13"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, list("2026-12-01", "2027-01-12"))).andExpect(status().isOk());
        assertEquals(1, google.count("events.list"));
    }

    @Test
    void notConnectedIsNotFound() throws Exception {
        mockMvc.perform(as(user, list("2026-12-01", "2026-12-31"))).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("CALENDAR_NOT_CONNECTED"));
    }

    @Test
    void reconnectRequiredIsConflict() throws Exception {
        connectAs(user, family);
        jdbc.update("UPDATE family_calendar SET refresh_token_enc = NULL WHERE family_id = ?", family);
        mockMvc.perform(as(user, list("2026-12-01", "2026-12-31"))).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CALENDAR_RECONNECT_REQUIRED"));
        connectAs(user, family);
        google.refreshInvalidGrant = true;
        mockMvc.perform(as(user, list("2026-12-01", "2026-12-31"))).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CALENDAR_RECONNECT_REQUIRED"));
        assertEquals(null, jdbc.queryForObject("SELECT refresh_token_enc FROM family_calendar WHERE family_id = ?",
                String.class, family));
    }

    @Test
    void googleFailureIsBadGatewayWithoutLeakingDetails() throws Exception {
        connectAs(user, family);
        google.listFails = true;
        String body = mockMvc.perform(as(user, list("2026-12-01", "2026-12-31")))
                .andExpect(status().isBadGateway()).andExpect(jsonPath("$.code").value("CALENDAR_UNAVAILABLE"))
                .andReturn().getResponse().getContentAsString();
        assertFalse(body.contains(FakeGoogleCalendarClient.REFRESH_TOKEN));
    }

    @Test
    void eachFamilyReadsItsOwnCalendar() throws Exception {
        connectAs(user, family);
        connectAs(otherUser, otherFamily);
        String mine = jdbc.queryForObject("SELECT google_calendar_id FROM family_calendar WHERE family_id = ?",
                String.class, family);
        String theirs = jdbc.queryForObject("SELECT google_calendar_id FROM family_calendar WHERE family_id = ?",
                String.class, otherFamily);
        mockMvc.perform(as(user, list("2026-12-01", "2026-12-31"))).andExpect(status().isOk());
        assertEquals(mine, google.lastCalendarId);
        mockMvc.perform(as(otherUser, list("2026-12-01", "2026-12-31"))).andExpect(status().isOk());
        assertEquals(theirs, google.lastCalendarId);
    }
}
