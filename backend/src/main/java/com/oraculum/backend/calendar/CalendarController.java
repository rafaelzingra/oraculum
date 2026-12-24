package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/calendar")
public class CalendarController {
    private static final long MAX_DAYS = 42;
    private static final String INVALID_EVENT = "calendar.invalid_event";
    private static final Pattern EVENT_ID = Pattern.compile("[A-Za-z0-9_-]{1,1024}");
    private static final DateTimeFormatter TIME =
            DateTimeFormatter.ofPattern("HH:mm").withResolverStyle(ResolverStyle.STRICT);

    private final CalendarService calendar;
    private final SpecialDatesService specialDates;
    private final CalendarNoteService noteService;
    private final String frontendUrl;

    public CalendarController(CalendarService calendar, SpecialDatesService specialDates,
                              CalendarNoteService noteService,
                              @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.calendar = calendar;
        this.specialDates = specialDates;
        this.noteService = noteService;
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
            throw CalendarException.invalid("calendar.invalid_range");
        }
        return ResponseEntity.ok(calendar.events(user, start, end));
    }

    @GetMapping("/special-dates")
    public ResponseEntity<?> specialDates(Authentication authentication,
                                          @RequestParam(required = false) String from,
                                          @RequestParam(required = false) String to) {
        UUID user = userId(authentication);
        LocalDate start = parseDate(from);
        LocalDate end = parseDate(to);
        if (start == null || end == null || !end.isAfter(start) || ChronoUnit.DAYS.between(start, end) > MAX_DAYS) {
            throw CalendarException.invalid("calendar.invalid_range");
        }
        return ResponseEntity.ok(specialDates.between(user, start, end));
    }

    @PutMapping("/special-dates/note")
    public ResponseEntity<?> saveNote(Authentication authentication,
                                      @RequestBody(required = false) CalendarDtos.NoteRequest request) {
        UUID user = userId(authentication);
        if (request == null) {
            throw CalendarException.invalid("calendar.note_invalid");
        }
        return ResponseEntity.ok(noteService.save(user, parseDate(request.date()), request.kind(), request.ref(),
                request.note()));
    }

    @PostMapping("/events")
    public ResponseEntity<?> createEvent(Authentication authentication,
                                         @RequestBody(required = false) CreateEventRequest request) {
        UUID user = userId(authentication);
        GoogleCalendarClient.NewEvent event = validate(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(calendar.createEvent(user, event));
    }

    @PutMapping("/events/{eventId}")
    public ResponseEntity<?> updateEvent(Authentication authentication, @PathVariable String eventId,
                                         @RequestBody(required = false) CreateEventRequest request) {
        UUID user = userId(authentication);
        checkEventId(eventId);
        GoogleCalendarClient.NewEvent event = validate(request);
        return ResponseEntity.ok(calendar.updateEvent(user, eventId, event));
    }

    @PatchMapping("/events/{eventId}/done")
    public ResponseEntity<?> setDone(Authentication authentication, @PathVariable String eventId,
                                     @RequestBody(required = false) DoneRequest request) {
        UUID user = userId(authentication);
        checkEventId(eventId);
        if (request == null || request.done() == null) {
            throw CalendarException.invalid(INVALID_EVENT);
        }
        return ResponseEntity.ok(calendar.setDone(user, eventId, request.done()));
    }

    private static void checkEventId(String eventId) {
        if (!EVENT_ID.matcher(eventId).matches()) {
            throw CalendarException.invalid("calendar.invalid_event_id");
        }
    }

    @DeleteMapping("/events/{eventId}")
    public ResponseEntity<Void> deleteEvent(Authentication authentication, @PathVariable String eventId) {
        UUID user = userId(authentication);
        checkEventId(eventId);
        calendar.deleteEvent(user, eventId);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<CalendarDtos.ErrorResponse> malformed() {
        return failed(CalendarException.invalid(INVALID_EVENT));
    }

    record CreateEventRequest(String title, String date, Boolean allDay, String startTime, String endTime,
                              String description, String emoji) {
    }

    record DoneRequest(Boolean done) {
    }

    private static GoogleCalendarClient.NewEvent validate(CreateEventRequest request) {
        if (request == null || request.title() == null) {
            throw CalendarException.invalid(INVALID_EVENT);
        }
        String title = request.title().trim();
        LocalDate date = parseDate(request.date());
        String description = request.description();
        boolean allDay = Boolean.TRUE.equals(request.allDay());
        String emoji = request.emoji() == null ? "" : request.emoji();
        if (!emoji.isEmpty() && !CalendarEmojis.valid(emoji)) {
            throw CalendarException.invalid(INVALID_EVENT);
        }
        if (title.isEmpty() || title.length() > 200 || date == null
                || (description != null && description.length() > 2000)) {
            throw CalendarException.invalid(INVALID_EVENT);
        }
        if (allDay) {
            return new GoogleCalendarClient.NewEvent(title, description, date, true, null, null, emoji);
        }
        LocalTime start = parseTime(request.startTime());
        LocalTime end = parseTime(request.endTime());
        if (start == null || end == null || !end.isAfter(start)) {
            throw CalendarException.invalid(INVALID_EVENT);
        }
        return new GoogleCalendarClient.NewEvent(title, description, date, false, start, end, emoji);
    }

    private static LocalTime parseTime(String value) {
        if (value == null) {
            return null;
        }
        try {
            return LocalTime.parse(value, TIME);
        } catch (DateTimeParseException exception) {
            return null;
        }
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
            throw new CalendarException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "auth.unauthenticated");
        }
    }
}
