package com.oraculum.backend.notification;

import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class NotificationRepository {
    private final JdbcTemplate jdbc;

    public NotificationRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<String> findKeys(UUID userId) {
        return jdbc.queryForList("SELECT key FROM notification_read WHERE user_id = ? ORDER BY key", String.class,
                userId);
    }

    public void insertAll(UUID userId, List<String> keys) {
        jdbc.batchUpdate("""
                INSERT INTO notification_read (user_id, key) VALUES (?, ?)
                ON CONFLICT DO NOTHING
                """, keys, keys.size(), (statement, key) -> {
                    statement.setObject(1, userId);
                    statement.setString(2, key);
                });
    }

    /** Apaga só as leituras de avisos com janela; pantry e suggestion valem enquanto o estado durar. */
    public int deleteExpired(UUID userId) {
        return jdbc.update("""
                DELETE FROM notification_read
                WHERE user_id = ? AND read_at < now() - interval '30 days'
                  AND (key LIKE 'event:%' OR key LIKE 'special:%' OR key LIKE 'bill:%' OR key LIKE 'list:%')
                """, userId);
    }
}
