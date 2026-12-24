package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** Chamadas à Google Calendar API v3 que a Feature 028 usa. Nenhuma devolve ou registra o corpo de erro do Google. */
public interface GoogleCalendarClient {
    record Tokens(String accessToken, String refreshToken) {
    }

    /** Evento como a API devolve: {@code start} e {@code end} são datas se {@code allDay} (fim exclusivo), senão ISO-8601 com offset. */
    record CalendarEvent(String id, String title, boolean allDay, String start, String end, String description,
                         boolean done, String emoji) {
    }

    record NewEvent(String title, String description, LocalDate date, boolean allDay, LocalTime startTime,
                    LocalTime endTime, String emoji) {
    }

    /**
     * Falha ao falar com o Google. {@code invalidGrant} indica refresh token revogado ou expirado. {@code status} é o
     * HTTP do Google (0 sem resposta) e {@code reason} o motivo curto do corpo de erro (ex.: {@code
     * insufficientPermissions}), nunca a mensagem nem o token.
     */
    class GoogleCalendarException extends RuntimeException {
        private final boolean invalidGrant;
        private final int status;
        private final String reason;

        public GoogleCalendarException(String message, boolean invalidGrant) {
            this(message, invalidGrant, 0, "");
        }

        public GoogleCalendarException(String message, boolean invalidGrant, int status, String reason) {
            super(message);
            this.invalidGrant = invalidGrant;
            this.status = status;
            this.reason = reason == null ? "" : reason;
        }

        public boolean invalidGrant() {
            return invalidGrant;
        }

        public int status() {
            return status;
        }

        public String reason() {
            return reason;
        }
    }

    boolean isConfigured();

    /**
     * URL de consentimento ({@code access_type=offline}, {@code prompt=consent}, escopos {@code calendar.app.created}
     * e {@code calendar.acls}: o primeiro não autoriza {@code acl.insert}).
     */
    String consentUrl(String state);

    Tokens exchangeCode(String code);

    String refreshAccessToken(String refreshToken);

    String createCalendar(String accessToken, String name);

    void shareCalendar(String accessToken, String calendarId, String email);

    /** Se o calendário ainda existe e é visível com este token ({@code calendars.get}); 403/404/410 viram false. */
    boolean calendarExists(String accessToken, String calendarId);

    /** Uma única chamada {@code events.list} para {@code [from, to)} no fuso America/Sao_Paulo. */
    List<CalendarEvent> listEvents(String accessToken, String calendarId, LocalDate from, LocalDate to);

    CalendarEvent insertEvent(String accessToken, String calendarId, NewEvent event);

    /**
     * {@code events.patch} com {@code sendUpdates=none}: título, descrição, início e fim. Troca de dia inteiro para
     * horário (e inverso) anula o lado antigo. Grava ou remove só a chave {@code emoji} de {@code extendedProperties.shared}; não mexe em lembretes nem em {@code done}. 404 e 410 viram
     * {@link EventNotFoundException}.
     */
    CalendarEvent patchEvent(String accessToken, String calendarId, String eventId, NewEvent event);

    /** {@code events.patch} de {@code extendedProperties.shared.done}; desmarcar remove a chave. */
    CalendarEvent setDone(String accessToken, String calendarId, String eventId, boolean done);

    /** {@code events.delete} sem notificar convidados; 404 e 410 (evento já apagado) são sucesso silencioso. */
    void deleteEvent(String accessToken, String calendarId, String eventId);
}
