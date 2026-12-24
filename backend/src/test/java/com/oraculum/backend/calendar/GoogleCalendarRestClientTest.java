package com.oraculum.backend.calendar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withNoContent;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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

    private static final String PATCH_URL =
            "https://www.googleapis.com/calendar/v3/calendars/cal@group/events/abc?sendUpdates=none";
    private static final String EVENT_JSON = """
            {"id":"abc","summary":"Dentist","description":"Bring the card",
             "start":{"dateTime":"2026-12-15T10:00:00-03:00"},"end":{"dateTime":"2026-12-15T11:00:00-03:00"},
             "extendedProperties":{"shared":{"done":"true"}}}""";

    @Test
    void patchEventSendsOnlyTheEditableFieldsAndNullsTheOldSide() {
        RestTemplate template = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.bindTo(template).build();
        server.expect(requestTo(PATCH_URL)).andExpect(method(HttpMethod.PATCH))
                .andExpect(header("Authorization", "Bearer tok"))
                .andExpect(content().json("""
                        {"summary":"Dentist","description":"",
                         "start":{"date":null,"dateTime":"2026-12-15T10:00:00-03:00","timeZone":"America/Sao_Paulo"},
                         "end":{"date":null,"dateTime":"2026-12-15T11:00:00-03:00","timeZone":"America/Sao_Paulo"},
                         "extendedProperties":{"shared":{"emoji":null}}}""", true))
                .andRespond(withSuccess(EVENT_JSON, MediaType.APPLICATION_JSON));
        GoogleCalendarClient.CalendarEvent result = new GoogleCalendarRestClient("c", "s", "http://localhost/cb", template)
                .patchEvent("tok", "cal@group", "abc", new GoogleCalendarClient.NewEvent("Dentist", "",
                        java.time.LocalDate.parse("2026-12-15"), false, java.time.LocalTime.of(10, 0),
                        java.time.LocalTime.of(11, 0), null));
        server.verify();
        assertEquals("Bring the card", result.description());
        assertTrue(result.done());
    }

    @Test
    void productionHttpClientSendsPatchWithTheBodyToALocalServer() throws Exception {
        java.util.concurrent.atomic.AtomicReference<String> method = new java.util.concurrent.atomic.AtomicReference<>();
        java.util.concurrent.atomic.AtomicReference<String> target = new java.util.concurrent.atomic.AtomicReference<>();
        java.util.concurrent.atomic.AtomicReference<String> auth = new java.util.concurrent.atomic.AtomicReference<>();
        java.util.concurrent.atomic.AtomicReference<String> body = new java.util.concurrent.atomic.AtomicReference<>();
        com.sun.net.httpserver.HttpServer server =
                com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            method.set(exchange.getRequestMethod());
            target.set(exchange.getRequestURI().toString());
            auth.set(exchange.getRequestHeaders().getFirst("Authorization"));
            body.set(new String(exchange.getRequestBody().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8));
            byte[] response = EVENT_JSON.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, response.length);
            exchange.getResponseBody().write(response);
            exchange.close();
        });
        server.start();
        try {
            GoogleCalendarClient.CalendarEvent result = new GoogleCalendarRestClient("c", "s", "http://localhost/cb",
                    "http://127.0.0.1:" + server.getAddress().getPort() + "/calendar/v3")
                    .setDone("tok", "cal", "abc", true);
            assertEquals("PATCH", method.get());
            assertEquals("/calendar/v3/calendars/cal/events/abc?sendUpdates=none", target.get());
            assertEquals("Bearer tok", auth.get());
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            assertEquals(mapper.readTree("{\"extendedProperties\":{\"shared\":{\"done\":\"true\"}}}"),
                    mapper.readTree(body.get()));
            assertTrue(result.done());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void patchEventToAllDayNullsTheTimedSide() {
        RestTemplate template = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.bindTo(template).build();
        server.expect(requestTo(PATCH_URL)).andExpect(method(HttpMethod.PATCH))
                .andExpect(content().json("""
                        {"summary":"Trip","description":"x",
                         "start":{"date":"2026-12-20","dateTime":null,"timeZone":null},
                         "end":{"date":"2026-12-21","dateTime":null,"timeZone":null},
                         "extendedProperties":{"shared":{"emoji":"✈️"}}}""", true))
                .andRespond(withSuccess(EVENT_JSON, MediaType.APPLICATION_JSON));
        new GoogleCalendarRestClient("c", "s", "http://localhost/cb", template).patchEvent("tok", "cal@group",
                "abc", new GoogleCalendarClient.NewEvent("Trip", "x", java.time.LocalDate.parse("2026-12-20"), true,
                        null, null, "✈️"));
        server.verify();
    }

    @Test
    void setDoneWritesTheSharedPropertyAndNullRemovesIt() {
        RestTemplate template = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.bindTo(template).build();
        server.expect(requestTo(PATCH_URL)).andExpect(method(HttpMethod.PATCH))
                .andExpect(content().json("{\"extendedProperties\":{\"shared\":{\"done\":\"true\"}}}", true))
                .andRespond(withSuccess(EVENT_JSON, MediaType.APPLICATION_JSON));
        server.expect(requestTo(PATCH_URL)).andExpect(method(HttpMethod.PATCH))
                .andExpect(content().json("{\"extendedProperties\":{\"shared\":{\"done\":null}}}", true))
                .andRespond(withSuccess("{\"id\":\"abc\"}", MediaType.APPLICATION_JSON));
        GoogleCalendarRestClient client = new GoogleCalendarRestClient("c", "s", "http://localhost/cb", template);
        assertTrue(client.setDone("tok", "cal@group", "abc", true).done());
        GoogleCalendarClient.CalendarEvent undone = client.setDone("tok", "cal@group", "abc", false);
        assertFalse(undone.done());
        assertEquals("", undone.description());
        server.verify();
    }

    @Test
    void patchMapsNotFoundAndGoneToEventNotFoundAndOtherFailuresToErrors() {
        for (HttpStatus status : new HttpStatus[] {HttpStatus.NOT_FOUND, HttpStatus.GONE}) {
            RestTemplate template = new RestTemplate();
            MockRestServiceServer server = MockRestServiceServer.bindTo(template).build();
            server.expect(requestTo(PATCH_URL)).andRespond(withStatus(status));
            GoogleCalendarRestClient client = new GoogleCalendarRestClient("c", "s", "http://localhost/cb", template);
            assertThrows(EventNotFoundException.class, () -> client.setDone("tok", "cal@group", "abc", true));
        }
        RestTemplate template = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.bindTo(template).build();
        server.expect(requestTo(PATCH_URL)).andRespond(withStatus(HttpStatus.FORBIDDEN));
        GoogleCalendarRestClient client = new GoogleCalendarRestClient("c", "s", "http://localhost/cb", template);
        assertEquals(403, assertThrows(GoogleCalendarClient.GoogleCalendarException.class,
                () -> client.setDone("tok", "cal@group", "abc", true)).status());
    }

    @Test
    void isConfiguredNeedsAClientId() {
        assertTrue(new GoogleCalendarRestClient("client-1", "", "http://localhost/cb").isConfigured());
        assertFalse(new GoogleCalendarRestClient("", "", "http://localhost/cb").isConfigured());
    }

    @Test
    void insertSendsTheEmojiOnlyWhenPresentAndReadingDropsUnknownOnes() {
        RestTemplate template = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.bindTo(template).build();
        String url = "https://www.googleapis.com/calendar/v3/calendars/cal@group/events";
        server.expect(requestTo(url)).andExpect(method(HttpMethod.POST))
                .andExpect(content().json("{\"extendedProperties\":{\"shared\":{\"emoji\":\"💉\"}}}", false))
                .andRespond(withSuccess("{\"id\":\"a\",\"extendedProperties\":{\"shared\":{\"emoji\":\"💉\"}}}",
                        MediaType.APPLICATION_JSON));
        server.expect(requestTo(url)).andExpect(method(HttpMethod.POST))
                .andExpect(request -> assertFalse(((org.springframework.mock.http.client.MockClientHttpRequest) request)
                        .getBodyAsString().contains("extendedProperties")))
                .andRespond(withSuccess("{\"id\":\"b\",\"extendedProperties\":{\"shared\":{\"emoji\":\"x\"}}}",
                        MediaType.APPLICATION_JSON));
        GoogleCalendarRestClient client = new GoogleCalendarRestClient("c", "s", "http://localhost/cb", template);
        java.time.LocalDate date = java.time.LocalDate.parse("2026-12-20");
        assertEquals("💉", client.insertEvent("tok", "cal@group",
                new GoogleCalendarClient.NewEvent("A", null, date, true, null, null, "💉")).emoji());
        assertEquals("", client.insertEvent("tok", "cal@group",
                new GoogleCalendarClient.NewEvent("B", null, date, true, null, null, "")).emoji());
        server.verify();
    }

    @Test
    void emojiListHasTwentyFourDistinctEntries() {
        assertEquals(24, CalendarEmojis.ALL.size());
        assertTrue(CalendarEmojis.valid("📚"));
        assertFalse(CalendarEmojis.valid("📌"));
        assertEquals("", CalendarEmojis.clean(null));
    }
}
