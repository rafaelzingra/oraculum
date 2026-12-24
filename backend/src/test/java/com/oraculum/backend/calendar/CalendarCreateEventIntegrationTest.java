package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.LocalTime;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = "calendar.token-key=" + CalendarIntegrationSupport.KEY)
@AutoConfigureMockMvc
@Import(TestCalendarConfiguration.class)
@Tag("integration")
@ExtendWith(OutputCaptureExtension.class)
class CalendarCreateEventIntegrationTest extends CalendarIntegrationSupport {
    private static final String EVENTS = URL + "/events";

    private MockHttpServletRequestBuilder create(String json) {
        return post(EVENTS).contentType(MediaType.APPLICATION_JSON).content(json);
    }

    @Test
    void createsATimedEventInTheFamilyCalendar() throws Exception {
        connectAs(user, family);
        String calendarId = jdbc.queryForObject("SELECT google_calendar_id FROM family_calendar WHERE family_id = ?",
                String.class, family);
        mockMvc.perform(as(user, create("""
                {"title":" Dentist ","date":"2026-12-15","allDay":false,"startTime":"10:00","endTime":"11:30",
                 "description":"Bring the card"}""")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.title").value("Dentist"))
                .andExpect(jsonPath("$.allDay").value(false))
                .andExpect(jsonPath("$.start").value("2026-12-15T10:00:00-03:00"))
                .andExpect(jsonPath("$.end").value("2026-12-15T11:30:00-03:00"));
        assertEquals(1, google.insertedEvents.size());
        GoogleCalendarClient.NewEvent sent = google.insertedEvents.get(0);
        assertEquals("Dentist", sent.title());
        assertEquals("Bring the card", sent.description());
        assertEquals(LocalDate.parse("2026-12-15"), sent.date());
        assertEquals(LocalTime.of(10, 0), sent.startTime());
        assertEquals(calendarId, google.lastCalendarId);
    }

    @Test
    void createsAnAllDayEventWithoutTimes() throws Exception {
        connectAs(user, family);
        mockMvc.perform(as(user, create("{\"title\":\"Holiday\",\"date\":\"2026-12-25\",\"allDay\":true}")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.allDay").value(true))
                .andExpect(jsonPath("$.start").value("2026-12-25"));
        assertNull(google.insertedEvents.get(0).startTime());
    }

    @Test
    void invalidBodiesAreBadRequestWithoutCallingGoogle() throws Exception {
        connectAs(user, family);
        google.calls.clear();
        String longTitle = "x".repeat(201);
        String longDescription = "x".repeat(2001);
        for (String body : new String[] {
            "{}", "not json", "{\"title\":\"\",\"date\":\"2026-12-15\",\"allDay\":true}",
            "{\"title\":\"  \",\"date\":\"2026-12-15\",\"allDay\":true}",
            "{\"title\":\"" + longTitle + "\",\"date\":\"2026-12-15\",\"allDay\":true}",
            "{\"title\":\"A\",\"date\":\"15/12/2026\",\"allDay\":true}",
            "{\"title\":\"A\",\"allDay\":true}",
            "{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":true,\"description\":\"" + longDescription + "\"}",
            "{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":false}",
            "{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":false,\"startTime\":\"10:00\"}",
            "{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":false,\"startTime\":\"25:00\",\"endTime\":\"26:00\"}",
            "{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":false,\"startTime\":\"11:00\",\"endTime\":\"10:00\"}",
            "{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":false,\"startTime\":\"10:00\",\"endTime\":\"10:00\"}"
        }) {
            mockMvc.perform(as(user, create(body))).andExpect(status().isBadRequest());
        }
        assertEquals(0, google.calls.size());
    }

    @Test
    void notConnectedReconnectAndGoogleErrors() throws Exception {
        String body = "{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":true}";
        mockMvc.perform(as(user, create(body))).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("CALENDAR_NOT_CONNECTED"));
        connectAs(user, family);
        google.insertFails = true;
        String response = mockMvc.perform(as(user, create(body))).andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.code").value("CALENDAR_UNAVAILABLE")).andReturn().getResponse()
                .getContentAsString();
        assertFalse(response.contains(FakeGoogleCalendarClient.REFRESH_TOKEN));
        google.insertFails = false;
        google.refreshInvalidGrant = true;
        mockMvc.perform(as(user, create(body))).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CALENDAR_RECONNECT_REQUIRED"));
    }

    @Test
    void tokensNeverAppearInLogs(CapturedOutput output) throws Exception {
        String body = "{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":true}";
        mockMvc.perform(callback("bad", stateOf(user, family)));
        connectAs(user, family);
        mockMvc.perform(as(user, create(body))).andExpect(status().isCreated());
        google.insertFails = true;
        mockMvc.perform(as(user, create(body))).andExpect(status().isBadGateway());
        google.insertFails = false;
        google.refreshInvalidGrant = true;
        mockMvc.perform(as(user, create(body))).andExpect(status().isConflict());
        String logs = output.getAll();
        assertFalse(logs.contains(FakeGoogleCalendarClient.REFRESH_TOKEN));
        assertFalse(logs.contains("fake-access"));
    }

    @Test
    void createWithoutCookieIsUnauthorized() throws Exception {
        mockMvc.perform(create("{}")).andExpect(status().isUnauthorized());
    }

    @Test
    void eventGoesOnlyToTheCallersFamilyCalendar() throws Exception {
        connectAs(user, family);
        connectAs(otherUser, otherFamily);
        String theirs = jdbc.queryForObject("SELECT google_calendar_id FROM family_calendar WHERE family_id = ?",
                String.class, otherFamily);
        mockMvc.perform(as(otherUser, create("{\"title\":\"A\",\"date\":\"2026-12-15\",\"allDay\":true}")))
                .andExpect(status().isCreated());
        assertEquals(theirs, google.lastCalendarId);
    }

    @Test
    void storesTheEmojiFromTheListAndRejectsOthersWithoutCallingGoogle() throws Exception {
        connectAs(user, family);
        mockMvc.perform(as(user, create("{\"title\":\"Vacina\",\"date\":\"2026-12-25\",\"allDay\":true,\"emoji\":\"💉\"}")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.emoji").value("💉"));
        assertEquals("💉", google.insertedEvents.get(0).emoji());
        mockMvc.perform(as(user, create("{\"title\":\"A\",\"date\":\"2026-12-25\",\"allDay\":true}")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.emoji").value(""));
        google.calls.clear();
        mockMvc.perform(as(user, create("{\"title\":\"A\",\"date\":\"2026-12-25\",\"allDay\":true,\"emoji\":\"📌\"}")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        assertEquals(0, google.count("events.insert"));
    }
}
