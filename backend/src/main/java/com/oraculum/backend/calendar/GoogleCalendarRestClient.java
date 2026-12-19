package com.oraculum.backend.calendar;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

@Component
public class GoogleCalendarRestClient implements GoogleCalendarClient {
    /** {@code calendar.app.created} cria o calendário e lê/grava eventos nele; {@code acl.insert} exige {@code calendar.acls}. */
    static final String SCOPE = "https://www.googleapis.com/auth/calendar.app.created "
            + "https://www.googleapis.com/auth/calendar.acls";
    private static final String AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
    private static final String TOKEN_URL = "https://oauth2.googleapis.com/token";
    private static final String DEFAULT_API = "https://www.googleapis.com/calendar/v3";
    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
    private static final String FAILED = "Falha ao falar com o Google Calendar.";

    private static final ObjectMapper JSON = new ObjectMapper();

    private final RestTemplate restTemplate;
    private final String api;
    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;

    @Autowired
    public GoogleCalendarRestClient(
            @Value("${google.oidc.client-id:}") String clientId,
            @Value("${google.oidc.client-secret:}") String clientSecret,
            @Value("${google.calendar.redirect-uri}") String redirectUri) {
        this(clientId, clientSecret, redirectUri, DEFAULT_API);
    }

    /** Mesmo cliente HTTP de produção (JDK, que suporta PATCH), com a base da API trocável para teste. */
    GoogleCalendarRestClient(String clientId, String clientSecret, String redirectUri, String api) {
        this(clientId, clientSecret, redirectUri, new RestTemplate(new JdkClientHttpRequestFactory()), api);
    }

    GoogleCalendarRestClient(String clientId, String clientSecret, String redirectUri, RestTemplate restTemplate) {
        this(clientId, clientSecret, redirectUri, restTemplate, DEFAULT_API);
    }

    private GoogleCalendarRestClient(String clientId, String clientSecret, String redirectUri,
            RestTemplate restTemplate, String api) {
        this.restTemplate = restTemplate;
        this.api = api;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
    }

    @Override
    public boolean isConfigured() {
        return clientId != null && !clientId.isBlank();
    }

    @Override
    public String consentUrl(String state) {
        return UriComponentsBuilder.fromUriString(AUTH_URL)
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", redirectUri)
                .queryParam("response_type", "code")
                .queryParam("scope", SCOPE)
                .queryParam("access_type", "offline")
                .queryParam("prompt", "consent")
                .queryParam("state", state)
                .build().encode().toUriString();
    }

    @Override
    public Tokens exchangeCode(String code) {
        Map<String, Object> body = token(form("authorization_code", "code", code, "redirect_uri", redirectUri));
        Object access = body.get("access_token");
        Object refresh = body.get("refresh_token");
        if (access == null || refresh == null) {
            throw new GoogleCalendarException(FAILED, false);
        }
        return new Tokens(access.toString(), refresh.toString());
    }

    @Override
    public String refreshAccessToken(String refreshToken) {
        Map<String, Object> body = token(form("refresh_token", "refresh_token", refreshToken));
        Object access = body.get("access_token");
        if (access == null) {
            throw new GoogleCalendarException(FAILED, false);
        }
        return access.toString();
    }

    @Override
    public String createCalendar(String accessToken, String name) {
        Map<String, Object> body = call(HttpMethod.POST, api + "/calendars", accessToken,
                Map.of("summary", name, "timeZone", ZONE.getId()));
        return required(body, "id");
    }

    @Override
    public void shareCalendar(String accessToken, String calendarId, String email) {
        String url = UriComponentsBuilder.fromUriString(api + "/calendars/{id}/acl")
                .queryParam("sendNotifications", true).buildAndExpand(calendarId).encode().toUriString();
        call(HttpMethod.POST, url, accessToken,
                Map.of("role", "writer", "scope", Map.of("type", "user", "value", email)));
    }

    @Override
    public boolean calendarExists(String accessToken, String calendarId) {
        String url = UriComponentsBuilder.fromUriString(api + "/calendars/{id}").buildAndExpand(calendarId).encode()
                .toUriString();
        try {
            call(HttpMethod.GET, url, accessToken, null);
            return true;
        } catch (GoogleCalendarException exception) {
            int status = exception.status();
            if (status == 403 || status == 404 || status == 410) {
                return false;
            }
            throw exception;
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    public List<CalendarEvent> listEvents(String accessToken, String calendarId, LocalDate from, LocalDate to) {
        String url = UriComponentsBuilder.fromUriString(api + "/calendars/{id}/events")
                .queryParam("singleEvents", true)
                .queryParam("orderBy", "startTime")
                .queryParam("timeZone", ZONE.getId())
                .queryParam("maxResults", 2500)
                .queryParam("timeMin", from.atStartOfDay(ZONE).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .queryParam("timeMax", to.atStartOfDay(ZONE).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .buildAndExpand(calendarId).encode().toUriString();
        Map<String, Object> body = call(HttpMethod.GET, url, accessToken, null);
        List<CalendarEvent> events = new ArrayList<>();
        Object items = body.get("items");
        if (items instanceof List<?> list) {
            for (Object item : list) {
                if (item instanceof Map<?, ?> map) {
                    events.add(toEvent((Map<String, Object>) map));
                }
            }
        }
        return events;
    }

    @Override
    public CalendarEvent insertEvent(String accessToken, String calendarId, NewEvent event) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("summary", event.title());
        if (event.description() != null && !event.description().isBlank()) {
            body.put("description", event.description());
        }
        if (event.allDay()) {
            body.put("start", Map.of("date", event.date().toString()));
            body.put("end", Map.of("date", event.date().plusDays(1).toString()));
        } else {
            body.put("start", dateTime(event.date(), event.startTime()));
            body.put("end", dateTime(event.date(), event.endTime()));
        }
        if (event.emoji() != null && !event.emoji().isEmpty()) {
            body.put("extendedProperties", Map.of("shared", Map.of("emoji", event.emoji())));
        }
        body.put("reminders", Map.of("useDefault", false,
                "overrides", List.of(Map.of("method", "popup", "minutes", 30))));
        String url = UriComponentsBuilder.fromUriString(api + "/calendars/{id}/events")
                .buildAndExpand(calendarId).encode().toUriString();
        return toEvent(call(HttpMethod.POST, url, accessToken, body));
    }

    @Override
    public CalendarEvent patchEvent(String accessToken, String calendarId, String eventId, NewEvent event) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("summary", event.title());
        body.put("description", event.description() == null ? "" : event.description());
        Map<String, Object> start = new LinkedHashMap<>();
        Map<String, Object> end = new LinkedHashMap<>();
        if (event.allDay()) {
            start.put("date", event.date().toString());
            start.put("dateTime", null);
            start.put("timeZone", null);
            end.put("date", event.date().plusDays(1).toString());
            end.put("dateTime", null);
            end.put("timeZone", null);
        } else {
            start.put("date", null);
            start.putAll(dateTime(event.date(), event.startTime()));
            end.put("date", null);
            end.putAll(dateTime(event.date(), event.endTime()));
        }
        body.put("start", start);
        body.put("end", end);
        Map<String, Object> shared = new LinkedHashMap<>();
        shared.put("emoji", event.emoji() == null || event.emoji().isEmpty() ? null : event.emoji());
        body.put("extendedProperties", Map.of("shared", shared));
        return patch(accessToken, calendarId, eventId, body);
    }

    @Override
    public CalendarEvent setDone(String accessToken, String calendarId, String eventId, boolean done) {
        Map<String, Object> shared = new LinkedHashMap<>();
        shared.put("done", done ? "true" : null);
        return patch(accessToken, calendarId, eventId, Map.of("extendedProperties", Map.of("shared", shared)));
    }

    private CalendarEvent patch(String accessToken, String calendarId, String eventId, Map<String, Object> body) {
        String url = UriComponentsBuilder.fromUriString(api + "/calendars/{id}/events/{eventId}")
                .queryParam("sendUpdates", "none")
                .buildAndExpand(calendarId, eventId).encode().toUriString();
        try {
            return toEvent(call(HttpMethod.PATCH, url, accessToken, body));
        } catch (GoogleCalendarException exception) {
            if (exception.status() == 404 || exception.status() == 410) {
                throw new EventNotFoundException();
            }
            throw exception;
        }
    }

    @Override
    public void deleteEvent(String accessToken, String calendarId, String eventId) {
        String url = UriComponentsBuilder.fromUriString(api + "/calendars/{id}/events/{eventId}")
                .queryParam("sendUpdates", "none")
                .buildAndExpand(calendarId, eventId).encode().toUriString();
        try {
            call(HttpMethod.DELETE, url, accessToken, null);
        } catch (GoogleCalendarException exception) {
            if (exception.status() != 404 && exception.status() != 410) {
                throw exception;
            }
        }
    }

    private Map<String, Object> dateTime(LocalDate date, java.time.LocalTime time) {
        ZonedDateTime zoned = date.atTime(time).atZone(ZONE);
        return Map.of("dateTime", zoned.format(DateTimeFormatter.ISO_OFFSET_DATE_TIME), "timeZone", ZONE.getId());
    }

    @SuppressWarnings("unchecked")
    private CalendarEvent toEvent(Map<String, Object> item) {
        Map<String, Object> start = (Map<String, Object>) item.getOrDefault("start", Map.of());
        Map<String, Object> end = (Map<String, Object>) item.getOrDefault("end", Map.of());
        boolean allDay = start.get("date") != null;
        String startValue = String.valueOf(allDay ? start.get("date") : start.get("dateTime"));
        String endValue = String.valueOf(allDay ? end.get("date") : end.get("dateTime"));
        Object summary = item.get("summary");
        Object description = item.get("description");
        Object properties = item.get("extendedProperties");
        boolean done = properties instanceof Map<?, ?> map && map.get("shared") instanceof Map<?, ?> shared
                && "true".equals(shared.get("done"));
        String emoji = properties instanceof Map<?, ?> map && map.get("shared") instanceof Map<?, ?> shared
                && shared.get("emoji") instanceof String value ? CalendarEmojis.clean(value) : "";
        return new CalendarEvent(required(item, "id"), summary == null ? "" : summary.toString(), allDay,
                startValue, endValue, description == null ? "" : description.toString(), done, emoji);
    }

    private String required(Map<String, Object> body, String key) {
        Object value = body.get(key);
        if (value == null) {
            throw new GoogleCalendarException(FAILED, false);
        }
        return value.toString();
    }

    private MultiValueMap<String, String> form(String grantType, String... pairs) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("grant_type", grantType);
        for (int i = 0; i < pairs.length; i += 2) {
            form.add(pairs[i], pairs[i + 1]);
        }
        return form;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> token(MultiValueMap<String, String> form) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        try {
            Map<String, Object> body = restTemplate.postForObject(TOKEN_URL, new HttpEntity<>(form, headers),
                    Map.class);
            if (body == null) {
                throw new GoogleCalendarException(FAILED, false);
            }
            return body;
        } catch (HttpStatusCodeException exception) {
            boolean invalidGrant = exception.getStatusCode().value() == 400
                    && exception.getResponseBodyAsString().contains("invalid_grant");
            throw new GoogleCalendarException(FAILED, invalidGrant);
        } catch (RestClientException exception) {
            throw new GoogleCalendarException(FAILED, false);
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> call(HttpMethod method, String url, String accessToken, Object payload) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        headers.setContentType(MediaType.APPLICATION_JSON);
        try {
            Map<String, Object> body = restTemplate.exchange(java.net.URI.create(url), method,
                    new HttpEntity<>(payload, headers), Map.class).getBody();
            return body == null ? Map.of() : body;
        } catch (HttpStatusCodeException exception) {
            throw new GoogleCalendarException(FAILED, false, exception.getStatusCode().value(),
                    reason(exception.getResponseBodyAsString()));
        } catch (RestClientException exception) {
            throw new GoogleCalendarException(FAILED, false);
        }
    }

    /**
     * Motivo curto do erro da Calendar API ({@code error.errors[0].reason}, senão {@code error.status}), só letras e
     * sublinhado, para log e classificação. A mensagem do Google não sai daqui.
     */
    static String reason(String body) {
        try {
            JsonNode error = JSON.readTree(body == null ? "" : body).path("error");
            String reason = error.path("errors").path(0).path("reason").asText("");
            if (reason.isBlank()) {
                reason = error.path("status").asText("");
            }
            String clean = reason.replaceAll("[^A-Za-z_]", "");
            return clean.length() > 64 ? clean.substring(0, 64) : clean;
        } catch (java.io.IOException | RuntimeException exception) {
            return "";
        }
    }
}
