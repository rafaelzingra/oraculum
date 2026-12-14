package com.oraculum.backend.calendar;

import org.springframework.http.HttpStatus;

/** Erro de negócio do calendário com o status HTTP e o código do contrato. Nunca carrega corpo de erro do Google. */
public class CalendarException extends RuntimeException {
    private final HttpStatus status;
    private final String code;

    public CalendarException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus status() {
        return status;
    }

    public String code() {
        return code;
    }

    public static CalendarException notConfigured() {
        return new CalendarException(HttpStatus.SERVICE_UNAVAILABLE, "CALENDAR_NOT_CONFIGURED",
                "Google Calendar não configurado.");
    }

    public static CalendarException notConnected() {
        return new CalendarException(HttpStatus.NOT_FOUND, "CALENDAR_NOT_CONNECTED", "Calendário não conectado.");
    }

    public static CalendarException reconnectRequired() {
        return new CalendarException(HttpStatus.CONFLICT, "CALENDAR_RECONNECT_REQUIRED",
                "Reconecte o calendário.");
    }

    public static CalendarException unavailable() {
        return new CalendarException(HttpStatus.BAD_GATEWAY, "CALENDAR_UNAVAILABLE",
                "Google Calendar indisponível.");
    }

    public static CalendarException invalid(String message) {
        return new CalendarException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
    }

    public static CalendarException noFamily() {
        return new CalendarException(HttpStatus.CONFLICT, "FAMILY_NOT_FOUND", "Família não encontrada.");
    }
}
