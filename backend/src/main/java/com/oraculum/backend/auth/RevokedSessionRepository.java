package com.oraculum.backend.auth;

import java.time.Instant;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class RevokedSessionRepository {
    private final JdbcTemplate jdbcTemplate;

    public RevokedSessionRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /** Encerra a sessão e, na mesma transação, apaga as linhas já expiradas. */
    @Transactional
    public void revoke(UUID jti, Instant expiresAt) {
        jdbcTemplate.update(
                "INSERT INTO revoked_session (jti, expires_at) VALUES (?::uuid, ?) ON CONFLICT DO NOTHING",
                jti.toString(), java.sql.Timestamp.from(expiresAt));
        jdbcTemplate.update("DELETE FROM revoked_session WHERE expires_at < now()");
    }

    public boolean isRevoked(UUID jti) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM revoked_session WHERE jti = ?::uuid", Integer.class, jti.toString());
        return count != null && count > 0;
    }
}
