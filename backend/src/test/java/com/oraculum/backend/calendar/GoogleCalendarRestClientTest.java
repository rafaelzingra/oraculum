package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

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

    @Test
    void isConfiguredNeedsAClientId() {
        assertTrue(new GoogleCalendarRestClient("client-1", "", "http://localhost/cb").isConfigured());
        assertFalse(new GoogleCalendarRestClient("", "", "http://localhost/cb").isConfigured());
    }
}
