package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/calendar")
public class CalendarController {
    private static final long MAX_DAYS = 42;

    private final CalendarService calendar;
    private final String frontendUrl;

    public CalendarController(CalendarService calendar,
                              @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.calendar = calendar;
        this.frontendUrl = frontendUrl;
    }

    @GetMapping
    public ResponseEntity<?> status(Authentication authentication) {
        return ResponseEntity.ok(calendar.status(userId(authentication)));
    }

    @GetMapping("/connect")
    public ResponseEntity<?> connect(Authentication authentication) {
        return ResponseEntity.ok(calendar.connect(userId(authentication)));
    }

    @GetMapping("/callback")
    public ResponseEntity<Void> callback(@RequestParam(required = false) String code,
                                         @RequestParam(required = false) String state,
                                         @RequestParam(required = false) String error) {
        String query = calendar.callback(code, state, error) ? "calendarConnected=1" : "calendarError=1";
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, frontendUrl + "/?" + query + "#calendar")
                .build();
    }

    @GetMapping("/events")
    public ResponseEntity<?> events(Authentication authentication, @RequestParam(required = false) String from,
                                    @RequestParam(required = false) String to) {
        UUID user = userId(authentication);
        LocalDate start = parseDate(from);
        LocalDate end = parseDate(to);
        if (start == null || end == null || !end.isAfter(start) || ChronoUnit.DAYS.between(start, end) > MAX_DAYS) {
            throw CalendarException.invalid("Intervalo de datas inválido.");
        }
        return ResponseEntity.ok(calendar.events(user, start, end));
    }

    private static LocalDate parseDate(String value) {
        if (value == null) {
            return null;
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException exception) {
            return null;
        }
    }

    @DeleteMapping
    public ResponseEntity<Void> disconnect(Authentication authentication) {
        calendar.disconnect(userId(authentication));
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(CalendarException.class)
    public ResponseEntity<CalendarDtos.ErrorResponse> failed(CalendarException exception) {
        return ResponseEntity.status(exception.status())
                .body(new CalendarDtos.ErrorResponse(exception.getMessage(), exception.code()));
    }

    static UUID userId(Authentication authentication) {
        try {
            return UUID.fromString(authentication.getPrincipal().toString());
        } catch (RuntimeException exception) {
            throw new CalendarException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Não autenticado.");
        }
    }
}
