package com.oraculum.backend.member;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class FamilyMemberRepository {
    private final JdbcTemplate jdbcTemplate;

    public FamilyMemberRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public FamilyMember create(UUID familyId, String name, boolean responsible, Gender gender) {
        UUID memberId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO family_member (id, family_id, name, responsible, gender)
                VALUES (?::uuid, ?::uuid, ?, ?, ?)
                """, memberId.toString(), familyId.toString(), name, responsible, gender.name());
        return findByIdAndFamilyId(memberId, familyId)
                .orElseThrow(() -> new IllegalStateException("Falha ao persistir o membro."));
    }

    public List<FamilyMember> findByFamilyId(UUID familyId) {
        return jdbcTemplate.query("""
                SELECT id, family_id, name, responsible, primary_responsible, created_at, birth_date, gender
                FROM family_member
                WHERE family_id = ?::uuid
                ORDER BY created_at, id
                """,
                (rs, rowNum) -> mapMember(rs),
                familyId.toString());
    }

    public Optional<FamilyMember> findByIdAndFamilyId(UUID memberId, UUID familyId) {
        var members = jdbcTemplate.query("""
                SELECT id, family_id, name, responsible, primary_responsible, created_at, birth_date, gender
                FROM family_member
                WHERE id = ?::uuid AND family_id = ?::uuid
                """,
                (rs, rowNum) -> mapMember(rs),
                memberId.toString(), familyId.toString());
        return members.stream().findFirst();
    }

    public boolean updateResponsible(UUID memberId, UUID familyId, boolean responsible) {
        int updated = jdbcTemplate.update("""
                UPDATE family_member
                SET responsible = ?, primary_responsible = CASE WHEN ? THEN primary_responsible ELSE FALSE END
                WHERE id = ?::uuid AND family_id = ?::uuid
                """, responsible, responsible, memberId.toString(), familyId.toString());
        return updated == 1;
    }

    public boolean updateName(UUID memberId, UUID familyId, String name) {
        return jdbcTemplate.update("UPDATE family_member SET name = ? WHERE id = ? AND family_id = ?",
                name, memberId, familyId) == 1;
    }

    public boolean updateBirthDate(UUID memberId, UUID familyId, java.time.LocalDate birthDate) {
        return jdbcTemplate.update("UPDATE family_member SET birth_date = ? WHERE id = ? AND family_id = ?",
                birthDate, memberId, familyId) == 1;
    }

    public boolean updateGender(UUID memberId, UUID familyId, Gender gender) {
        return jdbcTemplate.update("UPDATE family_member SET gender = ? WHERE id = ? AND family_id = ?",
                gender.name(), memberId, familyId) == 1;
    }

    public void clearPrimary(UUID familyId) {
        jdbcTemplate.update("UPDATE family_member SET primary_responsible = FALSE "
                + "WHERE family_id = ? AND primary_responsible", familyId);
    }

    public boolean setPrimary(UUID memberId, UUID familyId) {
        return jdbcTemplate.update("UPDATE family_member SET primary_responsible = TRUE "
                + "WHERE id = ? AND family_id = ? AND responsible", memberId, familyId) == 1;
    }

    public boolean delete(UUID memberId, UUID familyId) {
        int deleted = jdbcTemplate.update("""
                DELETE FROM family_member
                WHERE id = ?::uuid AND family_id = ?::uuid
                """, memberId.toString(), familyId.toString());
        return deleted == 1;
    }

    private FamilyMember mapMember(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new FamilyMember(
                UUID.fromString(rs.getString("id")),
                UUID.fromString(rs.getString("family_id")),
                rs.getString("name"),
                rs.getBoolean("responsible"),
                rs.getBoolean("primary_responsible"),
                rs.getObject("created_at", OffsetDateTime.class),
                rs.getObject("birth_date", java.time.LocalDate.class),
                Gender.valueOf(rs.getString("gender")));
    }
}
