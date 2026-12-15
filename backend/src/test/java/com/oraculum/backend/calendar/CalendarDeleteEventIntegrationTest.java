package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@SpringBootTest(properties = "calendar.token-key=" + CalendarIntegrationSupport.KEY)
@AutoConfigureMockMvc
@Import(TestCalendarConfiguration.class)
@Tag("integration")
class CalendarDeleteEventIntegrationTest extends CalendarIntegrationSupport {
    private static final String EVENT = URL + "/events/abc_20261214T130000Z";

    @Test
    void deletesTheEventInTheFamilyCalendar() throws Exception {
        connectAs(user, family);
        String calendarId = jdbc.queryForObject("SELECT google_calendar_id FROM family_calendar WHERE family_id = ?",
                String.class, family);
        mockMvc.perform(as(user, delete(EVENT))).andExpect(status().isNoContent());
        assertEquals(java.util.List.of("abc_20261214T130000Z"), google.deletedEventIds);
        assertEquals(calendarId, google.lastCalendarId);
    }

    @Test
    void alreadyMissingEventIsStillNoContent() throws Exception {
        // 404 e 410 do Google já viram sucesso no client; o fake responde sem erro.
        connectAs(user, family);
        mockMvc.perform(as(user, delete(EVENT))).andExpect(status().isNoContent());
    }

    @Test
    void googleRefusalIsBadGatewayWithoutTokens() throws Exception {
        connectAs(user, family);
        google.deleteFails = true;
        String response = mockMvc.perform(as(user, delete(EVENT))).andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.code").value("CALENDAR_UNAVAILABLE")).andReturn().getResponse()
                .getContentAsString();
        assertFalse(response.contains(FakeGoogleCalendarClient.REFRESH_TOKEN));
    }

    @Test
    void notConnectedAndReconnectRequired() throws Exception {
        mockMvc.perform(as(user, delete(EVENT))).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("CALENDAR_NOT_CONNECTED"));
        connectAs(user, family);
        google.refreshInvalidGrant = true;
        mockMvc.perform(as(user, delete(EVENT))).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CALENDAR_RECONNECT_REQUIRED"));
        assertEquals(0, google.count("events.delete"));
    }

    @Test
    void invalidEventIdIsBadRequestWithoutCallingGoogle() throws Exception {
        connectAs(user, family);
        google.calls.clear();
        for (String id : new String[] {"a.b", "a%20b", "a%2Fb", "x".repeat(1025), "a@b"}) {
            mockMvc.perform(as(user, delete(URL + "/events/" + id))).andExpect(status().isBadRequest());
        }
        assertEquals(0, google.calls.size());
    }

    @Test
    void withoutCookieIsUnauthorized() throws Exception {
        mockMvc.perform(delete(EVENT)).andExpect(status().isUnauthorized());
    }

    @Test
    void deletesOnlyInTheCallersFamilyCalendar() throws Exception {
        connectAs(user, family);
        connectAs(otherUser, otherFamily);
        String theirs = jdbc.queryForObject("SELECT google_calendar_id FROM family_calendar WHERE family_id = ?",
                String.class, otherFamily);
        mockMvc.perform(as(otherUser, delete(EVENT))).andExpect(status().isNoContent());
        assertEquals(theirs, google.lastCalendarId);
    }
}
