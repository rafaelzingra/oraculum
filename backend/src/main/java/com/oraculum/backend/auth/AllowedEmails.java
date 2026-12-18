package com.oraculum.backend.auth;

import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Lista de e-mails que podem ter conta no app (uso pessoal). Vem de {@code ALLOWED_EMAILS}, um array JSON
 * guardado num secret do GitHub e passado à Lambda pelo deploy; os e-mails nunca ficam no repositório.
 * Vazia, libera todos (desenvolvimento e testes); em produção o Terraform exige pelo menos um e-mail.
 * A comparação ignora maiúsculas e espaços.
 */
@Component
public class AllowedEmails {
    private final Set<String> emails;

    public AllowedEmails(@Value("${auth.allowed-emails:}") String json) {
        this.emails = parse(json);
    }

    public static AllowedEmails allowAll() {
        return new AllowedEmails("");
    }

    public boolean isAllowed(String email) {
        if (emails.isEmpty()) {
            return true;
        }
        return email != null && emails.contains(normalize(email));
    }

    private static Set<String> parse(String json) {
        if (json == null || json.isBlank()) {
            return Set.of();
        }
        try {
            java.util.List<String> list = new ObjectMapper().readValue(json, new TypeReference<java.util.List<String>>() { });
            Set<String> parsed = list.stream()
                    .filter(item -> item != null && !item.isBlank())
                    .map(AllowedEmails::normalize)
                    .collect(Collectors.toUnmodifiableSet());
            if (parsed.isEmpty()) {
                throw new IllegalStateException("ALLOWED_EMAILS não tem nenhum e-mail.");
            }
            return parsed;
        } catch (com.fasterxml.jackson.core.JacksonException exception) {
            throw new IllegalStateException("ALLOWED_EMAILS precisa ser um array JSON de e-mails.", exception);
        }
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
