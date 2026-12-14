package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class CalendarShareFailureTest {
    private static String classify(int status, String reason) {
        return CalendarService.definitiveFailure(
                new GoogleCalendarClient.GoogleCalendarException("falha", false, status, reason));
    }

    @Test
    void missingScopeIsDefinitiveAndAsksForANewConnection() {
        assertEquals(CalendarService.SCOPE_FAILURE, classify(403, "insufficientPermissions"));
        assertEquals(CalendarService.SCOPE_FAILURE, classify(403, "ACCESS_TOKEN_SCOPE_INSUFFICIENT"));
    }

    @Test
    void otherClientErrorsAreDefinitive() {
        assertEquals("400:invalid", classify(400, "invalid"));
        assertEquals("403:forbidden", classify(403, "forbidden"));
        assertEquals("404", classify(404, ""));
    }

    @Test
    void networkAuthRateLimitAndServerErrorsAreRetried() {
        assertNull(classify(0, ""));
        assertNull(classify(401, "authError"));
        assertNull(classify(429, "rateLimitExceeded"));
        assertNull(classify(403, "userRateLimitExceeded"));
        assertNull(classify(503, "backendError"));
    }
}
