package com.oraculum.backend.auth;

import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class UserRepository {
    private final JdbcTemplate jdbcTemplate;

    public UserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean existsByEmail(String email) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM app_user WHERE email = ?",
                Integer.class,
                email);
        return count != null && count > 0;
    }

    public void create(UUID id, String email, String passwordHash) {
        jdbcTemplate.update(
                "INSERT INTO app_user (id, email, password_hash) VALUES (?::uuid, ?, ?)",
                id.toString(), email, passwordHash);
    }

    public Optional<User> findByEmail(String email) {
        var users = jdbcTemplate.query(
                "SELECT id, email, password_hash, created_at FROM app_user WHERE email = ?",
                (rs, rowNum) -> new User(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("email"),
                        rs.getString("password_hash"),
                        rs.getObject("created_at", java.time.OffsetDateTime.class)),
                email);
        return users.stream().findFirst();
    }

    public Optional<User> findById(UUID id) {
        var users = jdbcTemplate.query(
                "SELECT id, email, password_hash, created_at FROM app_user WHERE id = ?::uuid",
                (rs, rowNum) -> new User(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("email"),
                        rs.getString("password_hash"),
                        rs.getObject("created_at", java.time.OffsetDateTime.class)),
                id.toString());
        return users.stream().findFirst();
    }
}
