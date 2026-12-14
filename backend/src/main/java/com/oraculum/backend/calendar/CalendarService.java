package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class CalendarService {
    private static final Logger log = LoggerFactory.getLogger(CalendarService.class);

    private final FamilyRepository families;
    private final CalendarRepository calendars;
    private final GoogleCalendarClient google;
    private final CalendarTokenCipher cipher;
    private final JwtService jwtService;

    public CalendarService(FamilyRepository families, CalendarRepository calendars, GoogleCalendarClient google,
                           CalendarTokenCipher cipher, JwtService jwtService) {
        this.families = families;
        this.calendars = calendars;
        this.google = google;
        this.cipher = cipher;
        this.jwtService = jwtService;
    }

    public CalendarDtos.Status status(UUID userId) {
        Family family = requireFamily(userId);
        CalendarRepository.Link link = calendars.find(family.id()).orElse(null);
        if (link == null) {
            return new CalendarDtos.Status(false, false, null, null, List.of());
        }
        String name = calendarName(family);
        String tokenPlain = readToken(link);
        if (tokenPlain == null) {
            return new CalendarDtos.Status(true, true, name, link.connectedByEmail(), List.of());
        }
        List<String> notShared = shareMissing(family.id(), link, tokenPlain);
        if (notShared == null) {
            return new CalendarDtos.Status(true, true, name, link.connectedByEmail(), List.of());
        }
        return new CalendarDtos.Status(true, false, name, link.connectedByEmail(), notShared);
    }

    public CalendarDtos.ConnectResponse connect(UUID userId) {
        Family family = requireFamily(userId);
        if (!google.isConfigured() || !cipher.isConfigured()) {
            throw CalendarException.notConfigured();
        }
        return new CalendarDtos.ConnectResponse(google.consentUrl(jwtService.generateCalendarState(userId,
                family.id())));
    }

    /** Devolve se a conexão foi gravada; qualquer falha vira {@code false} sem gravar nada. */
    public boolean callback(String code, String state, String error) {
        try {
            if (error != null || state == null || code == null || code.isBlank() || !cipher.isConfigured()) {
                return false;
            }
            JwtService.CalendarState parsed = jwtService.parseCalendarState(state);
            Family family = families.findByUserId(parsed.userId()).orElse(null);
            if (family == null || !family.id().equals(parsed.familyId())) {
                return false;
            }
            GoogleCalendarClient.Tokens tokens = google.exchangeCode(code);
            String calendarId = google.createCalendar(tokens.accessToken(), calendarName(family));
            List<String> shared = new ArrayList<>();
            for (String email : calendars.familyEmails(family.id())) {
                if (share(tokens.accessToken(), calendarId, email)) {
                    shared.add(email);
                }
            }
            calendars.replaceConnection(family.id(), calendarId, parsed.userId(),
                    cipher.encrypt(tokens.refreshToken()), shared);
            return true;
        } catch (RuntimeException exception) {
            log.warn("Calendar callback failed: {}", exception.getClass().getSimpleName());
            return false;
        }
    }
    public List<CalendarDtos.EventResponse> events(UUID userId, LocalDate from, LocalDate to) {
        Access access = access(userId);
        try {
            return google.listEvents(access.accessToken(), access.calendarId(), from, to).stream()
                    .map(CalendarService::toResponse).toList();
        } catch (GoogleCalendarClient.GoogleCalendarException exception) {
            throw CalendarException.unavailable();
        }
    }

    public CalendarDtos.EventResponse createEvent(UUID userId, GoogleCalendarClient.NewEvent event) {
        Access access = access(userId);
        try {
            return toResponse(google.insertEvent(access.accessToken(), access.calendarId(), event));
        } catch (GoogleCalendarClient.GoogleCalendarException exception) {
            throw CalendarException.unavailable();
        }
    }

    private static CalendarDtos.EventResponse toResponse(GoogleCalendarClient.CalendarEvent event) {
        return new CalendarDtos.EventResponse(event.id(), event.title(), event.allDay(), event.start(), event.end());
    }

    public void disconnect(UUID userId) {
        calendars.delete(requireFamily(userId).id());
    }

    /** Vínculo mais access token válido, ou o erro do contrato (404, 409, 502). */
    Access access(UUID userId) {
        Family family = requireFamily(userId);
        CalendarRepository.Link link = calendars.find(family.id()).orElseThrow(CalendarException::notConnected);
        String refresh = readToken(link);
        if (refresh == null) {
            throw CalendarException.reconnectRequired();
        }
        String accessToken = accessToken(family.id(), refresh);
        if (accessToken == null) {
            throw CalendarException.reconnectRequired();
        }
        return new Access(link.googleCalendarId(), accessToken);
    }

    record Access(String calendarId, String accessToken) {
    }

    /** Null se a família precisa reconectar; senão os e-mails que continuam sem compartilhamento. */
    private List<String> shareMissing(UUID familyId, CalendarRepository.Link link, String refresh) {
        List<String> missing = new ArrayList<>(calendars.familyEmails(familyId));
        missing.removeAll(calendars.sharedEmails(familyId));
        if (missing.isEmpty()) {
            return missing;
        }
        String accessToken;
        try {
            accessToken = accessToken(familyId, refresh);
        } catch (CalendarException exception) {
            return missing;
        }
        if (accessToken == null) {
            return null;
        }
        List<String> notShared = new ArrayList<>();
        for (String email : missing) {
            if (share(accessToken, link.googleCalendarId(), email)) {
                calendars.addShare(familyId, email);
            } else {
                notShared.add(email);
            }
        }
        return notShared;
    }

    private boolean share(String accessToken, String calendarId, String email) {
        try {
            google.shareCalendar(accessToken, calendarId, email);
            return true;
        } catch (GoogleCalendarClient.GoogleCalendarException exception) {
            log.warn("Calendar share failed for one address");
            return false;
        }
    }

    /** Access token novo, ou null se o Google recusou o refresh token (e o estado virou "reconectar"). */
    private String accessToken(UUID familyId, String refresh) {
        try {
            return google.refreshAccessToken(refresh);
        } catch (GoogleCalendarClient.GoogleCalendarException exception) {
            if (exception.invalidGrant()) {
                calendars.clearToken(familyId);
                return null;
            }
            throw CalendarException.unavailable();
        }
    }

    /** Refresh token em texto, ou null se precisa reconectar (nulo, ilegível ou sem chave). */
    private String readToken(CalendarRepository.Link link) {
        if (link.refreshTokenEnc() == null || !cipher.isConfigured()) {
            return null;
        }
        try {
            return cipher.decrypt(link.refreshTokenEnc());
        } catch (IllegalStateException exception) {
            calendars.clearToken(link.familyId());
            return null;
        }
    }

    private String calendarName(Family family) {
        return "Oraculum - " + family.name();
    }

    private Family requireFamily(UUID userId) {
        return families.findByUserId(userId).orElseThrow(CalendarException::noFamily);
    }
}
