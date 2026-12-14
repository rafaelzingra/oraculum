package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** Chamadas à Google Calendar API v3 que a Feature 028 usa. Nenhuma devolve ou registra o corpo de erro do Google. */
public interface GoogleCalendarClient {
    record Tokens(String accessToken, String refreshToken) {
    }

    /** Evento como a API devolve: {@code start} e {@code end} são datas se {@code allDay} (fim exclusivo), senão ISO-8601 com offset. */
    record CalendarEvent(String id, String title, boolean allDay, String start, String end) {
    }

    record NewEvent(String title, String description, LocalDate date, boolean allDay, LocalTime startTime,
                    LocalTime endTime) {
    }

    /** Falha ao falar com o Google. {@code invalidGrant} indica refresh token revogado ou expirado. */
    class GoogleCalendarException extends RuntimeException {
        private final boolean invalidGrant;

        public GoogleCalendarException(String message, boolean invalidGrant) {
            super(message);
            this.invalidGrant = invalidGrant;
        }

        public boolean invalidGrant() {
            return invalidGrant;
        }
    }

    boolean isConfigured();

    /** URL de consentimento ({@code access_type=offline}, {@code prompt=consent}, escopo {@code calendar.app.created}). */
    String consentUrl(String state);

    Tokens exchangeCode(String code);

    String refreshAccessToken(String refreshToken);

    String createCalendar(String accessToken, String name);

    void shareCalendar(String accessToken, String calendarId, String email);

    /** Uma única chamada {@code events.list} para {@code [from, to)} no fuso America/Sao_Paulo. */
    List<CalendarEvent> listEvents(String accessToken, String calendarId, LocalDate from, LocalDate to);

    CalendarEvent insertEvent(String accessToken, String calendarId, NewEvent event);
}
