package com.oraculum.backend.store;

import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class StoreRepository {
    private final JdbcTemplate jdbc;

    public StoreRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Store create(UUID familyId, String name) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?)", id, familyId, name);
        return new Store(id, familyId, name);
    }

    public List<Store> findByFamilyId(UUID familyId) {
        return jdbc.query("SELECT id, family_id, name FROM store WHERE family_id = ? ORDER BY id",
                (rs, row) -> new Store(rs.getObject("id", UUID.class), rs.getObject("family_id", UUID.class),
                        rs.getString("name")), familyId);
    }

    public boolean exists(UUID familyId, UUID id) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM store WHERE family_id = ? AND id = ?)", Boolean.class, familyId, id));
    }

    public int purchases(UUID familyId, UUID id) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM purchase WHERE family_id = ? AND store_id = ?",
                Integer.class, familyId, id);
        return count == null ? 0 : count;
    }

    public boolean delete(UUID familyId, UUID id) {
        return jdbc.update("DELETE FROM store WHERE family_id = ? AND id = ?", familyId, id) == 1;
    }

    public boolean update(UUID familyId, UUID id, String name) {
        return jdbc.update("UPDATE store SET name = ? WHERE family_id = ? AND id = ?", name, familyId, id) == 1;
    }
}
