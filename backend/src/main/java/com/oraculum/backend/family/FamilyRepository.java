package com.oraculum.backend.family;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class FamilyRepository {
    private final JdbcTemplate jdbcTemplate;

    public FamilyRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean existsByUserId(UUID userId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM user_family WHERE user_id = ?::uuid",
                Integer.class,
                userId.toString());
        return count != null && count > 0;
    }

    public void create(UUID familyId, String name) {
        jdbcTemplate.update(
                "INSERT INTO family (id, name) VALUES (?::uuid, ?)",
                familyId.toString(), name);
    }

    public void associate(UUID userId, UUID familyId) {
        jdbcTemplate.update(
                "INSERT INTO user_family (user_id, family_id) VALUES (?::uuid, ?::uuid)",
                userId.toString(), familyId.toString());
    }

    public boolean updateName(UUID familyId, String name) {
        return jdbcTemplate.update("UPDATE family SET name = ? WHERE id = ?", name, familyId) == 1;
    }

    public void lockFamily(UUID familyId) {
        jdbcTemplate.queryForObject("SELECT id FROM family WHERE id = ? FOR UPDATE", UUID.class, familyId);
    }

    public Optional<Family> findByUserId(UUID userId) {
        var families = jdbcTemplate.query("""
                SELECT f.id, f.name, f.created_at
                FROM family f
                JOIN user_family uf ON uf.family_id = f.id
                WHERE uf.user_id = ?::uuid
                """,
                (rs, rowNum) -> new Family(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("name"),
                        rs.getObject("created_at", OffsetDateTime.class)),
                userId.toString());
        return families.stream().findFirst();
    }
}
