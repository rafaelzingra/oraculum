package com.oraculum.backend.billreminder;

import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class BillReminderRepository {
    private final JdbcTemplate jdbc;

    public BillReminderRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<BillReminderDtos.BillResponse> list(UUID familyId) {
        return jdbc.query("""
                SELECT id, name, due_day FROM bill_reminder WHERE family_id = ? ORDER BY due_day, name, id
                """, (rs, row) -> new BillReminderDtos.BillResponse(rs.getString("id"), rs.getString("name"),
                rs.getInt("due_day")), familyId);
    }

    public int count(UUID familyId) {
        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM bill_reminder WHERE family_id = ?", Integer.class,
                familyId);
        return total == null ? 0 : total;
    }

    public void insert(UUID id, UUID familyId, String name, int dueDay) {
        jdbc.update("INSERT INTO bill_reminder (id, family_id, name, due_day) VALUES (?, ?, ?, ?)", id, familyId,
                name, dueDay);
    }

    public boolean update(UUID id, UUID familyId, String name, int dueDay) {
        return jdbc.update("UPDATE bill_reminder SET name = ?, due_day = ? WHERE id = ? AND family_id = ?", name,
                dueDay, id, familyId) == 1;
    }

    public boolean delete(UUID id, UUID familyId) {
        return jdbc.update("DELETE FROM bill_reminder WHERE id = ? AND family_id = ?", id, familyId) == 1;
    }
}
