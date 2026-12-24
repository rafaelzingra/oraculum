package com.oraculum.backend.calendar;

import com.oraculum.backend.i18n.Messages;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

public final class CalendarDtos {
    private CalendarDtos() {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Status(boolean connected, boolean reconnectRequired, String calendarName, String connectedByEmail,
                         List<String> notShared, boolean sharePermissionMissing) {
    }

    public record ConnectResponse(String url) {
    }

    public record EventResponse(String id, String title, boolean allDay, String start, String end,
                                String description, boolean done, String emoji) {
    }

    public record SpecialDateResponse(String date, String kind, String title, String emoji, String ref,
                                      String note) {
    }

    public record NoteRequest(String date, String kind, String ref, String note) {
    }

    public record NoteResponse(String date, String kind, String ref, String note) {
    }

    public record ErrorResponse(String error, String code) {
        public ErrorResponse {
            error = Messages.text(error);
        }

    }
}
