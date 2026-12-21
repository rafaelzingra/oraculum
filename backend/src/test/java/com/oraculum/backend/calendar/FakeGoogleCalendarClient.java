package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/** Google simulado dos testes: grava as chamadas e devolve o que o teste configurar. */
public class FakeGoogleCalendarClient implements GoogleCalendarClient {
    public static final String REFRESH_TOKEN = "fake-refresh-token-secret";

    public final List<String> calls = new CopyOnWriteArrayList<>();
    public final List<String> sharedEmails = new CopyOnWriteArrayList<>();
    public final List<String> createdCalendarNames = new CopyOnWriteArrayList<>();
    public final List<NewEvent> insertedEvents = new CopyOnWriteArrayList<>();
    public List<CalendarEvent> events = new ArrayList<>();
    public boolean configured = true;
    public boolean refreshInvalidGrant;
    public boolean listFails;
    public boolean insertFails;
    public boolean deleteFails;
    public boolean patchFails;
    /** 404 ou 410 nas próximas chamadas de patch: o evento sumiu. */
    public int patchMissingStatus;
    public final List<NewEvent> patchedEvents = new CopyOnWriteArrayList<>();
    public final List<String> patchedEventIds = new CopyOnWriteArrayList<>();
    public final List<Boolean> doneCalls = new CopyOnWriteArrayList<>();
    public final List<String> deletedEventIds = new CopyOnWriteArrayList<>();
    /** E-mails cujo compartilhamento falha de forma temporária (503). */
    public List<String> failShareFor = new ArrayList<>();
    /** Falha definitiva por e-mail, com status e motivo do Google. */
    public Map<String, GoogleCalendarException> shareErrors = new HashMap<>();
    /** Simula token sem {@code calendar.acls}: todo {@code acl.insert} dá 403 insufficientPermissions. */
    public boolean shareScopeMissing;
    /** Calendários que o token enxerga ({@code calendars.get}); os criados entram aqui. */
    public final Set<String> visibleCalendars = ConcurrentHashMap.newKeySet();
    public String lastCalendarId;
    public LocalDate lastFrom;
    public LocalDate lastTo;

    public void reset() {
        calls.clear();
        sharedEmails.clear();
        createdCalendarNames.clear();
        insertedEvents.clear();
        events = new ArrayList<>();
        configured = true;
        refreshInvalidGrant = false;
        listFails = false;
        insertFails = false;
        deleteFails = false;
        patchFails = false;
        patchMissingStatus = 0;
        patchedEvents.clear();
        patchedEventIds.clear();
        doneCalls.clear();
        deletedEventIds.clear();
        failShareFor = new ArrayList<>();
        shareErrors = new HashMap<>();
        shareScopeMissing = false;
        visibleCalendars.clear();
        lastCalendarId = null;
        lastFrom = null;
        lastTo = null;
    }

    public long count(String call) {
        return calls.stream().filter(call::equals).count();
    }

    @Override
    public boolean isConfigured() {
        return configured;
    }

    @Override
    public String consentUrl(String state) {
        return "https://accounts.example.test/auth?state=" + state;
    }

    @Override
    public Tokens exchangeCode(String code) {
        calls.add("exchangeCode");
        if ("bad".equals(code)) {
            throw new GoogleCalendarException("falha", false);
        }
        return new Tokens("fake-access", REFRESH_TOKEN);
    }

    @Override
    public String refreshAccessToken(String refreshToken) {
        calls.add("refresh");
        if (refreshInvalidGrant) {
            throw new GoogleCalendarException("falha", true);
        }
        return "fake-access";
    }

    @Override
    public String createCalendar(String accessToken, String name) {
        calls.add("createCalendar");
        createdCalendarNames.add(name);
        String id = "cal-" + UUID.randomUUID();
        visibleCalendars.add(id);
        return id;
    }

    @Override
    public boolean calendarExists(String accessToken, String calendarId) {
        calls.add("calendars.get");
        return visibleCalendars.contains(calendarId);
    }

    @Override
    public void shareCalendar(String accessToken, String calendarId, String email) {
        calls.add("share");
        if (shareScopeMissing) {
            throw new GoogleCalendarException("falha", false, 403, "insufficientPermissions");
        }
        if (failShareFor.contains(email)) {
            throw new GoogleCalendarException("falha", false, 503, "backendError");
        }
        if (shareErrors.containsKey(email)) {
            throw shareErrors.get(email);
        }
        sharedEmails.add(email);
    }

    @Override
    public List<CalendarEvent> listEvents(String accessToken, String calendarId, LocalDate from, LocalDate to) {
        calls.add("events.list");
        lastCalendarId = calendarId;
        lastFrom = from;
        lastTo = to;
        if (listFails) {
            throw new GoogleCalendarException("falha", false);
        }
        return events;
    }

    @Override
    public CalendarEvent insertEvent(String accessToken, String calendarId, NewEvent event) {
        calls.add("events.insert");
        lastCalendarId = calendarId;
        if (insertFails) {
            throw new GoogleCalendarException("falha", false);
        }
        insertedEvents.add(event);
        String start = event.allDay() ? event.date().toString() : event.date() + "T" + event.startTime() + ":00-03:00";
        String end = event.allDay() ? event.date().plusDays(1).toString()
                : event.date() + "T" + event.endTime() + ":00-03:00";
        return new CalendarEvent("evt-" + UUID.randomUUID(), event.title(), event.allDay(), start, end,
                event.description() == null ? "" : event.description(), false,
                event.emoji() == null ? "" : event.emoji());
    }

    @Override
    public CalendarEvent patchEvent(String accessToken, String calendarId, String eventId, NewEvent event) {
        calls.add("events.patch");
        lastCalendarId = calendarId;
        failPatchIfNeeded();
        patchedEvents.add(event);
        patchedEventIds.add(eventId);
        String start = event.allDay() ? event.date().toString() : event.date() + "T" + event.startTime() + ":00-03:00";
        String end = event.allDay() ? event.date().plusDays(1).toString()
                : event.date() + "T" + event.endTime() + ":00-03:00";
        return new CalendarEvent(eventId, event.title(), event.allDay(), start, end,
                event.description() == null ? "" : event.description(), false,
                event.emoji() == null ? "" : event.emoji());
    }

    @Override
    public CalendarEvent setDone(String accessToken, String calendarId, String eventId, boolean done) {
        calls.add("events.done");
        lastCalendarId = calendarId;
        failPatchIfNeeded();
        doneCalls.add(done);
        patchedEventIds.add(eventId);
        return new CalendarEvent(eventId, "Dentist", true, "2026-12-15", "2026-12-16", "", done, "");
    }

    private void failPatchIfNeeded() {
        if (patchMissingStatus == 404 || patchMissingStatus == 410) {
            throw new EventNotFoundException();
        }
        if (patchFails) {
            throw new GoogleCalendarException("falha", false, 403, "forbidden");
        }
    }

    @Override
    public void deleteEvent(String accessToken, String calendarId, String eventId) {
        calls.add("events.delete");
        lastCalendarId = calendarId;
        if (deleteFails) {
            throw new GoogleCalendarException("falha", false, 403, "forbidden");
        }
        deletedEventIds.add(eventId);
    }
}
