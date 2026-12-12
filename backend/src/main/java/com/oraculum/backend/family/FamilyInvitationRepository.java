package com.oraculum.backend.family;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class FamilyInvitationRepository {
    private final JdbcTemplate jdbc;

    public FamilyInvitationRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public int countUsers(UUID familyId) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM user_family WHERE family_id = ?", Integer.class, familyId);
        return count == null ? 0 : count;
    }

    public List<String> userEmails(UUID familyId) {
        return jdbc.queryForList("""
                SELECT u.email
                FROM user_family uf
                JOIN app_user u ON u.id = uf.user_id
                WHERE uf.family_id = ?
                ORDER BY uf.associated_at, u.email
                """, String.class, familyId);
    }

    public void revokeActive(UUID familyId) {
        jdbc.update("UPDATE family_invitation SET status = 'REVOKED' WHERE family_id = ? AND status = 'ACTIVE'", familyId);
    }

    /** A validade de 7 dias é calculada pelo banco, sem depender do relógio da aplicação (Solutions, Persistência). */
    public OffsetDateTime insert(UUID familyId, String tokenHash, UUID createdBy) {
        return jdbc.queryForObject("""
                INSERT INTO family_invitation (id, family_id, token_hash, created_by, expires_at, status)
                VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP + INTERVAL '7 days', 'ACTIVE')
                RETURNING expires_at
                """, OffsetDateTime.class, UUID.randomUUID(), familyId, tokenHash, createdBy);
    }

    public record ValidInvitation(UUID id, UUID familyId, String familyName, OffsetDateTime expiresAt) {
    }

    /** Convite que ainda vale: ativo e não expirado (Solutions, Persistência). */
    public Optional<ValidInvitation> findValid(String tokenHash, boolean forUpdate) {
        return jdbc.query("""
                SELECT i.id, i.family_id, f.name, i.expires_at
                FROM family_invitation i
                JOIN family f ON f.id = i.family_id
                WHERE i.token_hash = ? AND i.status = 'ACTIVE' AND i.expires_at > CURRENT_TIMESTAMP
                """ + (forUpdate ? " FOR UPDATE OF i" : ""),
                (rs, rowNum) -> new ValidInvitation(
                        rs.getObject("id", UUID.class),
                        rs.getObject("family_id", UUID.class),
                        rs.getString("name"),
                        rs.getObject("expires_at", OffsetDateTime.class)),
                tokenHash).stream().findFirst();
    }

    public void markAccepted(UUID invitationId, UUID userId) {
        jdbc.update("""
                UPDATE family_invitation SET status = 'ACCEPTED', accepted_by = ?, accepted_at = CURRENT_TIMESTAMP
                WHERE id = ? AND status = 'ACTIVE'
                """, userId, invitationId);
    }

    public Optional<OffsetDateTime> activeExpiry(UUID familyId) {
        return jdbc.queryForList("""
                SELECT expires_at FROM family_invitation
                WHERE family_id = ? AND status = 'ACTIVE' AND expires_at > CURRENT_TIMESTAMP
                """, OffsetDateTime.class, familyId).stream().findFirst();
    }
}
