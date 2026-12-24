package com.oraculum.backend.auth;

import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import com.fasterxml.jackson.core.JacksonException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Feature 052: e-mails que veem o painel de administração. Vem de {@code ADMIN_EMAILS}, um array JSON num secret
 * do GitHub. Vazio libera todo usuário logado (decisão do Rafael para a fase beta); preenchido, só os da lista.
 */
@Component
public class AdminEmails {
    private final Set<String> emails;

    public AdminEmails(@Value("${auth.admin-emails:}") String json) {
        this.emails = parse(json);
    }

    public boolean isAdmin(String email) {
        if (emails.isEmpty()) {
            return true;
        }
        return email != null && emails.contains(email.trim().toLowerCase(Locale.ROOT));
    }

    private static Set<String> parse(String json) {
        if (json == null || json.isBlank()) {
            return Set.of();
        }
        try {
            List<String> list = new ObjectMapper().readValue(json, new TypeReference<List<String>>() { });
            return list.stream()
                    .filter(item -> item != null && !item.isBlank())
                    .map(item -> item.trim().toLowerCase(Locale.ROOT))
                    .collect(Collectors.toUnmodifiableSet());
        } catch (JacksonException exception) {
            throw new IllegalStateException("ADMIN_EMAILS precisa ser um array JSON de e-mails.", exception);
        }
    }
}
