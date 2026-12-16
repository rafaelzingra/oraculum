package com.oraculum.backend.notification;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.oraculum.backend.i18n.Messages;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Feature 047: leituras de avisos por pessoa (a rota é da pessoa, não da família). */
@RestController
@RequestMapping("/users/me/notification-reads")
public class NotificationController {
    private static final int MAX_KEYS = 200;
    private static final int MAX_KEY_LENGTH = 200;

    private final NotificationService notifications;

    public NotificationController(NotificationService notifications) {
        this.notifications = notifications;
    }

    public record KeysResponse(List<String> keys) {
    }

    public record ErrorResponse(String error, String code) {
        public ErrorResponse {
            error = Messages.text(error);
        }
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication) {
        UUID userId = userId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(new KeysResponse(notifications.keys(userId)));
    }

    @PutMapping
    public ResponseEntity<?> markRead(Authentication authentication, @RequestBody(required = false) JsonNode body) {
        UUID userId = userId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        List<String> keys = validKeys(body);
        if (keys == null) return invalid();
        notifications.markRead(userId, keys);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> malformed() {
        return invalid();
    }

    private ResponseEntity<ErrorResponse> invalid() {
        return ResponseEntity.badRequest().body(new ErrorResponse("notifications.invalid_keys", "MUTATION_REJECTED"));
    }

    private List<String> validKeys(JsonNode body) {
        if (body == null || !body.isObject() || body.size() != 1 || !body.has("keys") || !body.get("keys").isArray()) {
            return null;
        }
        JsonNode array = body.get("keys");
        if (array.isEmpty() || array.size() > MAX_KEYS) return null;
        List<String> keys = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (JsonNode node : array) {
            if (!node.isTextual()) return null;
            String key = node.textValue();
            if (key.isBlank() || key.length() > MAX_KEY_LENGTH || !seen.add(key)) return null;
            keys.add(key);
        }
        return keys;
    }

    private UUID userId(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) return null;
        try {
            return UUID.fromString(authentication.getPrincipal().toString());
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }
}
