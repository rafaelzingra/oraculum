package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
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
    /** Falha gravada quando o token não tem {@code calendar.acls}: a tela pede para reconectar. */
    static final String SCOPE_FAILURE = "scope";
    private static final Set<String> SCOPE_REASONS = Set.of("insufficientPermissions",
            "ACCESS_TOKEN_SCOPE_INSUFFICIENT");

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
            return new CalendarDtos.Status(false, false, null, null, List.of(), false);
        }
        String name = calendarName(family);
        String tokenPlain = readToken(link);
        if (tokenPlain == null) {
            return new CalendarDtos.Status(true, true, name, link.connectedByEmail(), List.of(), false);
        }
        List<String> emails = calendars.familyEmailsExcept(family.id(), link.connectedBy());
        List<String> transientFailures = shareMissing(family.id(), link, tokenPlain, emails);
        if (transientFailures == null) {
            return new CalendarDtos.Status(true, true, name, link.connectedByEmail(), List.of(), false);
        }
        Map<String, String> shares = calendars.shares(family.id());
        List<String> notShared = new ArrayList<>();
        boolean permissionMissing = false;
        for (String email : emails) {
            String failure = shares.get(email);
            if (failure != null) {
                notShared.add(email);
                permissionMissing |= SCOPE_FAILURE.equals(failure);
            } else if (transientFailures.contains(email)) {
                notShared.add(email);
            }
        }
        return new CalendarDtos.Status(true, false, name, link.connectedByEmail(), notShared, permissionMissing);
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
            String calendarId = reusableCalendar(family.id(), tokens.accessToken());
            if (calendarId == null) {
                calendarId = google.createCalendar(tokens.accessToken(), calendarName(family));
            }
            Map<String, String> resolved = new LinkedHashMap<>();
            shareAll(tokens.accessToken(), calendarId, calendars.familyEmailsExcept(family.id(), parsed.userId()),
                    resolved);
            calendars.replaceConnection(family.id(), calendarId, parsed.userId(),
                    cipher.encrypt(tokens.refreshToken()), resolved);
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

    public CalendarDtos.EventResponse updateEvent(UUID userId, String eventId, GoogleCalendarClient.NewEvent event) {
        Access access = access(userId);
        try {
            return toResponse(google.patchEvent(access.accessToken(), access.calendarId(), eventId, event));
        } catch (EventNotFoundException exception) {
            throw CalendarException.eventNotFound();
        } catch (GoogleCalendarClient.GoogleCalendarException exception) {
            logFailure("Calendar event update failed", exception);
            throw CalendarException.unavailable();
        }
    }

    public CalendarDtos.EventResponse setDone(UUID userId, String eventId, boolean done) {
        Access access = access(userId);
        try {
            return toResponse(google.setDone(access.accessToken(), access.calendarId(), eventId, done));
        } catch (EventNotFoundException exception) {
            throw CalendarException.eventNotFound();
        } catch (GoogleCalendarClient.GoogleCalendarException exception) {
            logFailure("Calendar event done failed", exception);
            throw CalendarException.unavailable();
        }
    }

    public void deleteEvent(UUID userId, String eventId) {
        Access access = access(userId);
        try {
            google.deleteEvent(access.accessToken(), access.calendarId(), eventId);
        } catch (GoogleCalendarClient.GoogleCalendarException exception) {
            logFailure("Calendar event delete failed", exception);
            throw CalendarException.unavailable();
        }
    }

    private static CalendarDtos.EventResponse toResponse(GoogleCalendarClient.CalendarEvent event) {
        return new CalendarDtos.EventResponse(event.id(), event.title(), event.allDay(), event.start(), event.end(),
                event.description() == null ? "" : event.description(), event.done(),
                event.emoji() == null ? "" : event.emoji());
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

    /**
     * Calendário atual da família, se o novo token ainda o enxerga (reconexão da mesma conta Google, por exemplo para
     * conceder a permissão de compartilhar): mantém os eventos. Outra conta ou calendário apagado cria um novo (K3).
     */
    private String reusableCalendar(UUID familyId, String accessToken) {
        CalendarRepository.Link link = calendars.find(familyId).orElse(null);
        if (link == null) {
            return null;
        }
        try {
            return google.calendarExists(accessToken, link.googleCalendarId()) ? link.googleCalendarId() : null;
        } catch (GoogleCalendarClient.GoogleCalendarException exception) {
            logFailure("Calendar lookup failed", exception);
            return null;
        }
    }

    /**
     * Compartilha com quem ainda não tem tentativa resolvida. Null se a família precisa reconectar; senão os e-mails
     * com falha temporária, que voltam na próxima abertura. Falhas definitivas ficam gravadas e não se repetem.
     */
    private List<String> shareMissing(UUID familyId, CalendarRepository.Link link, String refresh,
                                      List<String> emails) {
        List<String> missing = new ArrayList<>(emails);
        missing.removeAll(calendars.shares(familyId).keySet());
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
        Map<String, String> resolved = new LinkedHashMap<>();
        List<String> transientFailures = shareAll(accessToken, link.googleCalendarId(), missing, resolved);
        resolved.forEach((email, failure) -> calendars.recordShare(familyId, email, failure));
        return transientFailures;
    }

    /**
     * Uma {@code acl.insert} por e-mail. Grava em {@code resolved} o compartilhado ({@code null}) ou a falha
     * definitiva; devolve as temporárias. Sem a permissão de compartilhar, para na primeira e marca o resto sem
     * chamar o Google.
     */
    private List<String> shareAll(String accessToken, String calendarId, List<String> emails,
                                  Map<String, String> resolved) {
        List<String> transientFailures = new ArrayList<>();
        boolean permissionMissing = false;
        for (String email : emails) {
            if (permissionMissing) {
                resolved.put(email, SCOPE_FAILURE);
                continue;
            }
            try {
                google.shareCalendar(accessToken, calendarId, email);
                resolved.put(email, null);
            } catch (GoogleCalendarClient.GoogleCalendarException exception) {
                logFailure("Calendar share failed for one address", exception);
                String failure = definitiveFailure(exception);
                if (failure == null) {
                    transientFailures.add(email);
                } else {
                    resolved.put(email, failure);
                    permissionMissing = SCOPE_FAILURE.equals(failure);
                }
            }
        }
        return transientFailures;
    }

    /**
     * Motivo a gravar para uma falha definitiva, ou null se vale tentar de novo (sem resposta, 401, 429, 5xx ou
     * limite de uso). Escopo insuficiente vira {@link #SCOPE_FAILURE}: só uma nova conexão resolve.
     */
    static String definitiveFailure(GoogleCalendarClient.GoogleCalendarException exception) {
        int status = exception.status();
        String reason = exception.reason();
        if (status == 0 || status == 401 || status == 429 || status >= 500
                || reason.toLowerCase(java.util.Locale.ROOT).contains("ratelimit")) {
            return null;
        }
        if (status == 403 && SCOPE_REASONS.contains(reason)) {
            return SCOPE_FAILURE;
        }
        return reason.isBlank() ? String.valueOf(status) : status + ":" + reason;
    }

    private static void logFailure(String message, GoogleCalendarClient.GoogleCalendarException exception) {
        log.warn("{}: status={} reason={}", message, exception.status(),
                exception.reason().isBlank() ? "-" : exception.reason());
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
