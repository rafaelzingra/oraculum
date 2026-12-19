package com.oraculum.backend.auth;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Feature 052: grava um evento por login com sucesso. Falhar ao gravar nunca pode impedir o login. */
@Component
public class LoginEvents {
    private static final Logger log = LoggerFactory.getLogger(LoginEvents.class);
    private final JdbcTemplate jdbcTemplate;

    public LoginEvents(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void record(UUID userId) {
        try {
            jdbcTemplate.update("INSERT INTO login_event (id, user_id) VALUES (?::uuid, ?::uuid)",
                    UUID.randomUUID().toString(), userId.toString());
        } catch (RuntimeException exception) {
            log.warn("Não foi possível registrar o evento de login", exception);
        }
    }
}
