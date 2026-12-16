package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import javax.crypto.SecretKey;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest(properties = "calendar.token-key=" + CalendarIntegrationSupport.KEY)
@AutoConfigureMockMvc
@Import(TestCalendarConfiguration.class)
@Tag("integration")
class CalendarConnectionIntegrationTest extends CalendarIntegrationSupport {
    private static final String OK = "http://localhost:5173/?calendarConnected=1#calendar";
    private static final String ERROR = "http://localhost:5173/?calendarError=1#calendar";

    private int linkCount() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM family_calendar WHERE family_id = ?", Integer.class, family);
    }

    @Test
    void routesNeedACookieExceptTheCallback() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
        mockMvc.perform(get(URL + "/connect")).andExpect(status().isUnauthorized());
        mockMvc.perform(delete(URL)).andExpect(status().isUnauthorized());
        mockMvc.perform(get(URL + "/events")).andExpect(status().isUnauthorized());
        mockMvc.perform(get(URL + "/callback")).andExpect(status().isFound())
                .andExpect(header().string("Location", ERROR));
        mockMvc.perform(get(URL + "/callback").param("code", "ok").param("state", "forged"))
                .andExpect(status().isFound()).andExpect(header().string("Location", ERROR));
        assertEquals(0, linkCount());
        assertEquals(0, google.calls.size());
    }

    @Test
    void withoutConnectionStatusIsDisconnected() throws Exception {
        mockMvc.perform(as(user, get(URL))).andExpect(status().isOk())
                .andExpect(jsonPath("$.connected").value(false))
                .andExpect(jsonPath("$.reconnectRequired").value(false))
                .andExpect(jsonPath("$.notShared.length()").value(0));
    }

    @Test
    void connectReturnsConsentUrlWithAStateForTheUserAndFamily() throws Exception {
        MvcResult result = mockMvc.perform(as(user, get(URL + "/connect"))).andExpect(status().isOk())
                .andReturn();
        String url = com.jayway.jsonpath.JsonPath.read(result.getResponse().getContentAsString(), "$.url");
        String state = url.substring(url.indexOf("state=") + 6);
        JwtServiceState parsed = new JwtServiceState(jwtService.parseCalendarState(state));
        assertEquals(user, parsed.state().userId());
        assertEquals(family, parsed.state().familyId());
    }

    private record JwtServiceState(com.oraculum.backend.auth.JwtService.CalendarState state) {
    }

    @Test
    void connectWithoutGoogleClientIsServiceUnavailable() throws Exception {
        google.configured = false;
        mockMvc.perform(as(user, get(URL + "/connect"))).andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("CALENDAR_NOT_CONFIGURED"));
    }

    @Test
    void callbackCreatesTheCalendarSharesWithEveryoneButTheOwnerAndStoresTheTokenEncrypted() throws Exception {
        String second = "second-" + user + "@example.test";
        addMember(family, second);
        mockMvc.perform(callback("ok", stateOf(user, family))).andExpect(status().isFound())
                .andExpect(header().string("Location", OK));

        assertEquals(List.of("Oraculum - Silva"), google.createdCalendarNames);
        assertEquals(List.of(second), google.sharedEmails);
        Map<String, Object> row = jdbc.queryForMap("SELECT * FROM family_calendar WHERE family_id = ?", family);
        assertEquals(user, row.get("connected_by"));
        String stored = (String) row.get("refresh_token_enc");
        assertNotEquals(FakeGoogleCalendarClient.REFRESH_TOKEN, stored);
        assertFalse(stored.contains(FakeGoogleCalendarClient.REFRESH_TOKEN));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM family_calendar_share WHERE family_id = ?",
                Integer.class, family));

        MvcResult status = mockMvc.perform(as(user, get(URL))).andExpect(status().isOk())
                .andExpect(jsonPath("$.connected").value(true))
                .andExpect(jsonPath("$.reconnectRequired").value(false))
                .andExpect(jsonPath("$.calendarName").value("Oraculum - Silva"))
                .andExpect(jsonPath("$.connectedByEmail").value(userEmail))
                .andExpect(jsonPath("$.notShared.length()").value(0))
                .andExpect(jsonPath("$.sharePermissionMissing").value(false)).andReturn();
        String body = status.getResponse().getContentAsString();
        assertFalse(body.contains(FakeGoogleCalendarClient.REFRESH_TOKEN));
        assertFalse(body.contains((String) row.get("google_calendar_id")));
    }

    @Test
    void reconnectingFromAnotherAccountCreatesANewCalendarAndRedoesTheShares() throws Exception {
        connectAs(user, family);
        String firstCalendar = jdbc.queryForObject("SELECT google_calendar_id FROM family_calendar WHERE family_id = ?",
                String.class, family);
        UUID second = addMemberId();
        google.sharedEmails.clear();
        google.visibleCalendars.clear();

        mockMvc.perform(callback("ok", stateOf(second, family))).andExpect(header().string("Location", OK));

        Map<String, Object> row = jdbc.queryForMap("SELECT * FROM family_calendar WHERE family_id = ?", family);
        assertNotEquals(firstCalendar, row.get("google_calendar_id"));
        assertEquals(second, row.get("connected_by"));
        assertEquals(2, google.createdCalendarNames.size());
        assertEquals(List.of(userEmail), google.sharedEmails);
        assertEquals(1, linkCount());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM family_calendar_share WHERE family_id = ?",
                Integer.class, family));
    }

    @Test
    void withoutSharePermissionTheFirstRefusalStopsTheSharesUntilAReconnectThatKeepsTheCalendar() throws Exception {
        String second = "second-" + user + "@example.test";
        String third = "third-" + user + "@example.test";
        addMember(family, second);
        addMember(family, third);
        google.shareScopeMissing = true;

        connectAs(user, family);

        assertEquals(1, google.count("share"));
        mockMvc.perform(as(user, get(URL))).andExpect(status().isOk())
                .andExpect(jsonPath("$.reconnectRequired").value(false))
                .andExpect(jsonPath("$.notShared.length()").value(2))
                .andExpect(jsonPath("$.sharePermissionMissing").value(true));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.notShared.length()").value(2));
        assertEquals(1, google.count("share"));
        assertEquals(0, google.count("refresh"));

        String calendar = jdbc.queryForObject("SELECT google_calendar_id FROM family_calendar WHERE family_id = ?",
                String.class, family);
        google.shareScopeMissing = false;
        connectAs(user, family);

        assertEquals(calendar, jdbc.queryForObject(
                "SELECT google_calendar_id FROM family_calendar WHERE family_id = ?", String.class, family));
        assertEquals(1, google.createdCalendarNames.size());
        assertEquals(List.of(second, third), google.sharedEmails);
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.notShared.length()").value(0))
                .andExpect(jsonPath("$.sharePermissionMissing").value(false));
    }

    @Test
    void aDefinitiveRefusalIsReportedAndNotRetriedOnEveryOpen() throws Exception {
        connectAs(user, family);
        String late = "late-" + user + "@example.test";
        addMember(family, late);
        google.shareErrors.put(late, new GoogleCalendarClient.GoogleCalendarException("falha", false, 400,
                "invalid"));

        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.notShared[0]").value(late))
                .andExpect(jsonPath("$.sharePermissionMissing").value(false));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.notShared[0]").value(late));
        assertEquals(1, google.count("share"));
        assertEquals("400:invalid", jdbc.queryForObject(
                "SELECT failure FROM family_calendar_share WHERE family_id = ? AND email = ?", String.class,
                family, late));
    }

    private java.util.UUID addMemberId() {
        return addMember(family, "late-" + user + "@example.test");
    }

    private static String tampered(String token) {
        int at = token.indexOf('.') + 5;
        char changed = token.charAt(at) == 'A' ? 'B' : 'A';
        return token.substring(0, at) + changed + token.substring(at + 1);
    }

    @Test
    void sessionJwtAndBadStatesAreRejectedWithoutWriting() throws Exception {
        mockMvc.perform(callback("ok", jwtService.generateToken(user))).andExpect(header().string("Location", ERROR));
        mockMvc.perform(callback("ok", tampered(stateOf(user, family)))).andExpect(header().string("Location", ERROR));
        SecretKey wrong = Keys.hmacShaKeyFor("another-secret-with-at-least-32-characters".getBytes());
        String forged = Jwts.builder().claim("purpose", "calendar-state").claim("uid", user.toString())
                .claim("fid", family.toString()).expiration(Date.from(Instant.now().plusSeconds(60)))
                .signWith(wrong).compact();
        mockMvc.perform(callback("ok", forged)).andExpect(header().string("Location", ERROR));
        String expired = Jwts.builder().claim("purpose", "calendar-state").claim("uid", user.toString())
                .claim("fid", family.toString()).expiration(Date.from(Instant.now().minusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor("change-this-development-secret-at-least-32-characters".getBytes()))
                .compact();
        mockMvc.perform(callback("ok", expired)).andExpect(header().string("Location", ERROR));
        assertEquals(0, linkCount());
        assertEquals(0, google.calls.size());
    }

    @Test
    void userWhoLeftTheFamilyBeforeTheCallbackDoesNotChangeTheConnection() throws Exception {
        connectAs(user, family);
        Map<String, Object> before = jdbc.queryForMap("SELECT * FROM family_calendar WHERE family_id = ?", family);
        String state = stateOf(user, family);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", user, otherFamily);
        google.calls.clear();

        mockMvc.perform(callback("ok", state)).andExpect(header().string("Location", ERROR));

        assertEquals(before, jdbc.queryForMap("SELECT * FROM family_calendar WHERE family_id = ?", family));
        assertEquals(0, google.calls.size());
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", user, family);
    }

    @Test
    void googleErrorOrExchangeFailureWritesNothing() throws Exception {
        mockMvc.perform(get(URL + "/callback").param("error", "access_denied").param("state", stateOf(user, family)))
                .andExpect(header().string("Location", ERROR));
        mockMvc.perform(callback("bad", stateOf(user, family))).andExpect(header().string("Location", ERROR));
        assertEquals(0, linkCount());
        assertEquals(0, google.createdCalendarNames.size());
    }

    @Test
    void lateMemberIsSharedOnTheNextStatusAndAFailureIsReportedAsNotShared() throws Exception {
        connectAs(user, family);
        google.sharedEmails.clear();
        String late = "late-" + user + "@example.test";
        addMember(family, late);
        google.failShareFor = List.of(late);

        mockMvc.perform(as(user, get(URL))).andExpect(status().isOk())
                .andExpect(jsonPath("$.notShared.length()").value(1)).andExpect(jsonPath("$.notShared[0]").value(late));
        assertEquals(0, google.sharedEmails.size());

        google.failShareFor = List.of();
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.notShared.length()").value(0));
        assertEquals(List.of(late), google.sharedEmails);
        google.sharedEmails.clear();
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.notShared.length()").value(0));
        assertEquals(0, google.sharedEmails.size());
    }

    @Test
    void invalidGrantMakesTheStatusReconnectRequiredAndANewConnectionClearsIt() throws Exception {
        connectAs(user, family);
        addMember(family, "late-" + user + "@example.test");
        google.refreshInvalidGrant = true;

        mockMvc.perform(as(user, get(URL))).andExpect(status().isOk())
                .andExpect(jsonPath("$.connected").value(true))
                .andExpect(jsonPath("$.reconnectRequired").value(true));
        assertNull(jdbc.queryForObject("SELECT refresh_token_enc FROM family_calendar WHERE family_id = ?",
                String.class, family));
        assertEquals(1, linkCount());

        google.refreshInvalidGrant = false;
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.reconnectRequired").value(true));
        connectAs(user, family);
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.reconnectRequired").value(false));
    }

    @Test
    void unreadableTokenMakesTheStatusReconnectRequired() throws Exception {
        connectAs(user, family);
        String foreign = new CalendarTokenCipher(CalendarTokenCipherTest.OTHER_KEY).encrypt("other");
        jdbc.update("UPDATE family_calendar SET refresh_token_enc = ? WHERE family_id = ?", foreign, family);
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.reconnectRequired").value(true));
        assertNull(jdbc.queryForObject("SELECT refresh_token_enc FROM family_calendar WHERE family_id = ?",
                String.class, family));
    }

    @Test
    void disconnectRemovesTheLinkAndIsIdempotent() throws Exception {
        connectAs(user, family);
        mockMvc.perform(as(user, delete(URL))).andExpect(status().isNoContent());
        assertEquals(0, linkCount());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM family_calendar_share WHERE family_id = ?",
                Integer.class, family));
        mockMvc.perform(as(user, delete(URL))).andExpect(status().isNoContent());
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.connected").value(false));
    }

    @Test
    void disconnectDoesNotTouchAnotherFamily() throws Exception {
        connectAs(user, family);
        mockMvc.perform(as(otherUser, delete(URL))).andExpect(status().isNoContent());
        assertEquals(1, linkCount());
    }
}
