package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withNoContent;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

@Tag("unit")
class GoogleCalendarRestClientTest {
    @Test
    void consentUrlAsksOfflineAccessToTheAppCreatedAndAclScopesOnly() {
        GoogleCalendarRestClient client = new GoogleCalendarRestClient("client-1", "secret", "http://localhost/cb");
        String url = client.consentUrl("state-1");
        assertTrue(url.startsWith("https://accounts.google.com/o/oauth2/v2/auth?"));
        assertTrue(url.contains("access_type=offline"));
        assertTrue(url.contains("prompt=consent"));
        assertTrue(url.contains("scope=https://www.googleapis.com/auth/calendar.app.created"
                + "%20https://www.googleapis.com/auth/calendar.acls&"));
        assertTrue(url.contains("state=state-1"));
        assertTrue(url.contains("client_id=client-1"));
        assertFalse(url.contains("secret"));
    }

    @Test
    void reasonKeepsOnlyTheShortCodeOfTheGoogleError() {
        assertEquals("insufficientPermissions", GoogleCalendarRestClient.reason("""
                {"error":{"code":403,"message":"Request had insufficient authentication scopes.",
                "errors":[{"message":"Insufficient Permission","domain":"global","reason":"insufficientPermissions"}],
                "status":"PERMISSION_DENIED"}}"""));
        assertEquals("NOT_FOUND", GoogleCalendarRestClient.reason("{\"error\":{\"code\":404,\"status\":\"NOT_FOUND\"}}"));
        assertEquals("", GoogleCalendarRestClient.reason("<html>bad gateway</html>"));
        assertEquals("", GoogleCalendarRestClient.reason(null));
    }

    private static final String DELETE_URL =
            "https://www.googleapis.com/calendar/v3/calendars/cal@group/events/abc_20261214T130000Z?sendUpdates=none";

    @Test
    void deleteEventCallsEventsDeleteWithoutNotifyingGuests() {
        RestTemplate template = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.bindTo(template).build();
        server.expect(requestTo(DELETE_URL)).andExpect(method(HttpMethod.DELETE))
                .andExpect(header("Authorization", "Bearer tok")).andRespond(withNoContent());
        new GoogleCalendarRestClient("c", "s", "http://localhost/cb", template)
                .deleteEvent("tok", "cal@group", "abc_20261214T130000Z");
        server.verify();
    }

    @Test
    void deleteEventTreatsNotFoundAndGoneAsSuccessAndOtherFailuresAsErrors() {
        for (HttpStatus status : new HttpStatus[] {HttpStatus.NOT_FOUND, HttpStatus.GONE}) {
            RestTemplate template = new RestTemplate();
            MockRestServiceServer server = MockRestServiceServer.bindTo(template).build();
            server.expect(requestTo(DELETE_URL)).andRespond(withStatus(status));
            new GoogleCalendarRestClient("c", "s", "http://localhost/cb", template)
                    .deleteEvent("tok", "cal@group", "abc_20261214T130000Z");
            server.verify();
        }
        for (HttpStatus status : new HttpStatus[] {HttpStatus.FORBIDDEN, HttpStatus.BAD_GATEWAY}) {
            RestTemplate template = new RestTemplate();
            MockRestServiceServer server = MockRestServiceServer.bindTo(template).build();
            server.expect(requestTo(DELETE_URL)).andRespond(withStatus(status));
            GoogleCalendarRestClient client = new GoogleCalendarRestClient("c", "s", "http://localhost/cb", template);
            GoogleCalendarClient.GoogleCalendarException error = assertThrows(
                    GoogleCalendarClient.GoogleCalendarException.class,
                    () -> client.deleteEvent("tok", "cal@group", "abc_20261214T130000Z"));
            assertEquals(status.value(), error.status());
        }
    }

    @Test
    void isConfiguredNeedsAClientId() {
        assertTrue(new GoogleCalendarRestClient("client-1", "", "http://localhost/cb").isConfigured());
        assertFalse(new GoogleCalendarRestClient("", "", "http://localhost/cb").isConfigured());
    }
}
