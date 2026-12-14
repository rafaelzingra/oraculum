package com.oraculum.backend.calendar;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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

    /** E-mails dos usuários da família, menos o de quem conectou (dono do calendário no Google). */
    public List<String> familyEmailsExcept(UUID familyId, UUID connectedBy) {
        return jdbc.queryForList("""
                SELECT u.email FROM app_user u JOIN user_family uf ON uf.user_id = u.id
                WHERE uf.family_id = ? AND u.id <> ? ORDER BY u.email
                """, String.class, familyId, connectedBy);
    }

    /** Tentativas já resolvidas: e-mail para {@code null} (compartilhado) ou o motivo da falha definitiva. */
    public Map<String, String> shares(UUID familyId) {
        Map<String, String> shares = new LinkedHashMap<>();
        jdbc.query("SELECT email, failure FROM family_calendar_share WHERE family_id = ? ORDER BY email",
                (org.springframework.jdbc.core.RowCallbackHandler) rs -> shares.put(rs.getString("email"),
                        rs.getString("failure")), familyId);
        return shares;
    }

    public void recordShare(UUID familyId, String email, String failure) {
        jdbc.update("""
                INSERT INTO family_calendar_share (family_id, email, failure) VALUES (?, ?, ?)
                ON CONFLICT (family_id, email) DO UPDATE SET failure = EXCLUDED.failure, shared_at = now()
                """, familyId, email, failure);
    }

    /**
     * Upsert do vínculo, limpeza dos compartilhamentos antigos e gravação dos resolvidos ({@code null} = compartilhado,
     * senão o motivo da falha definitiva), numa única transação.
     */
    @Transactional
    public void replaceConnection(UUID familyId, String calendarId, UUID connectedBy, String refreshTokenEnc,
                                  Map<String, String> shares) {
        jdbc.update("""
                INSERT INTO family_calendar (family_id, google_calendar_id, connected_by, refresh_token_enc)
                VALUES (?, ?, ?, ?)
                ON CONFLICT (family_id) DO UPDATE SET google_calendar_id = EXCLUDED.google_calendar_id,
                    connected_by = EXCLUDED.connected_by, refresh_token_enc = EXCLUDED.refresh_token_enc,
                    created_at = now()
                """, familyId, calendarId, connectedBy, refreshTokenEnc);
        jdbc.update("DELETE FROM family_calendar_share WHERE family_id = ?", familyId);
        shares.forEach((email, failure) -> recordShare(familyId, email, failure));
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
