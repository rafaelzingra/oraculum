package com.oraculum.backend.calendar;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class CalendarRepository {
    /** Vínculo da família; {@code refreshTokenEnc} nulo significa "reconectar". */
    public record Link(UUID familyId, String googleCalendarId, UUID connectedBy, String connectedByEmail,
                       String refreshTokenEnc) {
    }

    private final JdbcTemplate jdbc;

    public CalendarRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Link> find(UUID familyId) {
        return jdbc.query("""
                SELECT c.family_id, c.google_calendar_id, c.connected_by, u.email, c.refresh_token_enc
                FROM family_calendar c JOIN app_user u ON u.id = c.connected_by
                WHERE c.family_id = ?
                """, (rs, row) -> new Link(rs.getObject("family_id", UUID.class), rs.getString("google_calendar_id"),
                rs.getObject("connected_by", UUID.class), rs.getString("email"), rs.getString("refresh_token_enc")),
                familyId).stream().findFirst();
    }

    public List<String> familyEmails(UUID familyId) {
        return jdbc.queryForList("""
                SELECT u.email FROM app_user u JOIN user_family uf ON uf.user_id = u.id
                WHERE uf.family_id = ? ORDER BY u.email
                """, String.class, familyId);
    }

    public List<String> sharedEmails(UUID familyId) {
        return jdbc.queryForList("SELECT email FROM family_calendar_share WHERE family_id = ?", String.class,
                familyId);
    }

    public void addShare(UUID familyId, String email) {
        jdbc.update("INSERT INTO family_calendar_share (family_id, email) VALUES (?, ?) ON CONFLICT DO NOTHING",
                familyId, email);
    }

    /** Upsert do vínculo, limpeza dos compartilhamentos antigos e gravação dos novos, numa única transação. */
    @Transactional
    public void replaceConnection(UUID familyId, String calendarId, UUID connectedBy, String refreshTokenEnc,
                                  List<String> sharedEmails) {
        jdbc.update("""
                INSERT INTO family_calendar (family_id, google_calendar_id, connected_by, refresh_token_enc)
                VALUES (?, ?, ?, ?)
                ON CONFLICT (family_id) DO UPDATE SET google_calendar_id = EXCLUDED.google_calendar_id,
                    connected_by = EXCLUDED.connected_by, refresh_token_enc = EXCLUDED.refresh_token_enc,
                    created_at = now()
                """, familyId, calendarId, connectedBy, refreshTokenEnc);
        jdbc.update("DELETE FROM family_calendar_share WHERE family_id = ?", familyId);
        for (String email : sharedEmails) {
            addShare(familyId, email);
        }
    }

    public void clearToken(UUID familyId) {
        jdbc.update("UPDATE family_calendar SET refresh_token_enc = NULL WHERE family_id = ?", familyId);
    }

    @Transactional
    public void delete(UUID familyId) {
        jdbc.update("DELETE FROM family_calendar_share WHERE family_id = ?", familyId);
        jdbc.update("DELETE FROM family_calendar WHERE family_id = ?", familyId);
    }
}
