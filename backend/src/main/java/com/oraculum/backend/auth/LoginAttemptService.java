package com.oraculum.backend.auth;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Feature 024: limite de 5 falhas de login por e-mail em janela de 15 minutos, guardado no Postgres. */
@Service
public class LoginAttemptService {
    static final int MAX_FAILURES = 5;

    private final JdbcTemplate jdbcTemplate;

    public LoginAttemptService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean isLocked(String email) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM login_attempt WHERE email = ? AND failures >= ? "
                        + "AND window_start > now() - interval '15 minutes'",
                Integer.class, email, MAX_FAILURES);
        return count != null && count > 0;
    }

    /** Em transação própria: a falha continua gravada quando o login lança a exceção de credenciais. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordFailure(String email) {
        jdbcTemplate.update("DELETE FROM login_attempt WHERE window_start < now() - interval '15 minutes'");
        jdbcTemplate.update(
                "INSERT INTO login_attempt (email, failures, window_start) VALUES (?, 1, now()) "
                        + "ON CONFLICT (email) DO UPDATE SET "
                        + "failures = CASE WHEN login_attempt.window_start < now() - interval '15 minutes' "
                        + "THEN 1 ELSE login_attempt.failures + 1 END, "
                        + "window_start = CASE WHEN login_attempt.window_start < now() - interval '15 minutes' "
                        + "THEN now() ELSE login_attempt.window_start END",
                email);
    }

    public void clear(String email) {
        jdbcTemplate.update("DELETE FROM login_attempt WHERE email = ?", email);
    }
}
