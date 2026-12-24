package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.LocalTime;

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
class CalendarEditEventIntegrationTest extends CalendarIntegrationSupport {
    private static final String EVENT = URL + "/events/abc_20261214T130000Z";
    private static final String TIMED = """
            {"title":" Dentist ","date":"2026-12-15","allDay":false,"startTime":"10:00","endTime":"11:30",
             "description":"Bring the card"}""";

    private static MockHttpServletRequestBuilder edit(String url, String json) {
        return put(url).contentType(MediaType.APPLICATION_JSON).content(json);
    }

    private static MockHttpServletRequestBuilder done(String url, String json) {
        return patch(url + "/done").contentType(MediaType.APPLICATION_JSON).content(json);
    }

    @Test
    void updatesTheEventInTheFamilyCalendar() throws Exception {
        connectAs(user, family);
        String calendarId = jdbc.queryForObject("SELECT google_calendar_id FROM family_calendar WHERE family_id = ?",
                String.class, family);
        mockMvc.perform(as(user, edit(EVENT, TIMED))).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("abc_20261214T130000Z"))
                .andExpect(jsonPath("$.title").value("Dentist")).andExpect(jsonPath("$.allDay").value(false))
                .andExpect(jsonPath("$.description").value("Bring the card"))
                .andExpect(jsonPath("$.start").value("2026-12-15T10:00:00-03:00"));
        GoogleCalendarClient.NewEvent sent = google.patchedEvents.get(0);
        assertEquals("Dentist", sent.title());
        assertEquals(LocalDate.parse("2026-12-15"), sent.date());
        assertEquals(LocalTime.of(10, 0), sent.startTime());
        assertEquals(calendarId, google.lastCalendarId);
    }

    @Test
    void switchesToAllDayAndAcceptsAnEmptyDescription() throws Exception {
        connectAs(user, family);
        mockMvc.perform(as(user, edit(EVENT, "{\"title\":\"Trip\",\"date\":\"2026-12-20\",\"allDay\":true}")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.allDay").value(true))
                .andExpect(jsonPath("$.description").value("")).andExpect(jsonPath("$.end").value("2026-12-21"));
    }

    @Test
    void invalidBodyOrIdIsBadRequestWithoutCallingGoogle() throws Exception {
        connectAs(user, family);
        google.calls.clear();
        String longDescription = "x".repeat(2001);
        for (String body : new String[] {"", "{", "{}", "{\"title\":\"\",\"date\":\"2026-12-15\",\"allDay\":true}",
            "{\"title\":\"A\",\"date\":\"bad\",\"allDay\":true}",
            "{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":false,\"startTime\":\"22:00\",\"endTime\":\"00:00\"}",
            "{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":true,\"description\":\"" + longDescription + "\"}"}) {
            mockMvc.perform(as(user, edit(EVENT, body))).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        }
        mockMvc.perform(as(user, edit(URL + "/events/a.b", TIMED))).andExpect(status().isBadRequest());
        assertEquals(0, google.calls.size());
    }

    @Test
    void missingEventIsNotFoundForBothStatuses() throws Exception {
        connectAs(user, family);
        for (int status : new int[] {404, 410}) {
            google.patchMissingStatus = status;
            mockMvc.perform(as(user, edit(EVENT, TIMED))).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("EVENT_NOT_FOUND"));
            mockMvc.perform(as(user, done(EVENT, "{\"done\":true}"))).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("EVENT_NOT_FOUND"));
        }
    }

    @Test
    void connectionAndAuthErrors() throws Exception {
        mockMvc.perform(as(user, edit(EVENT, TIMED))).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("CALENDAR_NOT_CONNECTED"));
        mockMvc.perform(as(user, done(EVENT, "{\"done\":true}"))).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("CALENDAR_NOT_CONNECTED"));
        mockMvc.perform(edit(EVENT, TIMED)).andExpect(status().isUnauthorized());
        mockMvc.perform(done(EVENT, "{\"done\":true}")).andExpect(status().isUnauthorized());
        connectAs(user, family);
        google.refreshInvalidGrant = true;
        mockMvc.perform(as(user, edit(EVENT, TIMED))).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CALENDAR_RECONNECT_REQUIRED"));
        mockMvc.perform(as(user, done(EVENT, "{\"done\":true}"))).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CALENDAR_RECONNECT_REQUIRED"));
        assertEquals(0, google.count("events.patch") + google.count("events.done"));
    }

    @Test
    void googleRefusalIsBadGatewayWithoutTokens() throws Exception {
        connectAs(user, family);
        google.patchFails = true;
        String response = mockMvc.perform(as(user, edit(EVENT, TIMED))).andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.code").value("CALENDAR_UNAVAILABLE")).andReturn().getResponse()
                .getContentAsString();
        mockMvc.perform(as(user, done(EVENT, "{\"done\":true}"))).andExpect(status().isBadGateway());
        assertFalse(response.contains(FakeGoogleCalendarClient.REFRESH_TOKEN));
    }

    @Test
    void marksAndUnmarksDone() throws Exception {
        connectAs(user, family);
        mockMvc.perform(as(user, done(EVENT, "{\"done\":true}"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.done").value(true));
        mockMvc.perform(as(user, done(EVENT, "{\"done\":false}"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.done").value(false));
        assertEquals(java.util.List.of(true, false), google.doneCalls);
    }

    @Test
    void invalidDoneBodyOrIdIsBadRequestWithoutCallingGoogle() throws Exception {
        connectAs(user, family);
        google.calls.clear();
        for (String body : new String[] {"", "{", "{}", "{\"done\":null}", "{\"done\":\"x\"}"}) {
            mockMvc.perform(as(user, done(EVENT, body))).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        }
        mockMvc.perform(as(user, done(URL + "/events/a.b", "{\"done\":true}"))).andExpect(status().isBadRequest());
        assertEquals(0, google.calls.size());
    }

    @Test
    void editsOnlyInTheCallersFamilyCalendar() throws Exception {
        connectAs(user, family);
        connectAs(otherUser, otherFamily);
        String theirs = jdbc.queryForObject("SELECT google_calendar_id FROM family_calendar WHERE family_id = ?",
                String.class, otherFamily);
        mockMvc.perform(as(otherUser, edit(EVENT, TIMED))).andExpect(status().isOk());
        assertEquals(theirs, google.lastCalendarId);
    }

    @Test
    void updatesAndRemovesTheEmojiAndRejectsOthers() throws Exception {
        connectAs(user, family);
        mockMvc.perform(as(user, edit(EVENT, "{\"title\":\"Trip\",\"date\":\"2026-12-20\",\"allDay\":true,\"emoji\":\"✈️\"}")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.emoji").value("✈️"));
        assertEquals("✈️", google.patchedEvents.get(0).emoji());
        mockMvc.perform(as(user, edit(EVENT, "{\"title\":\"Trip\",\"date\":\"2026-12-20\",\"allDay\":true}")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.emoji").value(""));
        assertEquals("", google.patchedEvents.get(1).emoji());
        google.calls.clear();
        mockMvc.perform(as(user, edit(EVENT, "{\"title\":\"Trip\",\"date\":\"2026-12-20\",\"allDay\":true,\"emoji\":\"x\"}")))
                .andExpect(status().isBadRequest());
        assertEquals(0, google.count("events.patch"));
    }
}
