package com.oraculum.backend.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

/** Feature 052: agregação por dia no fuso de São Paulo. */
@SpringBootTest
@Tag("integration")
class AccessStatsRepositoryTest {
    @Autowired private AccessStatsRepository repository;
    @Autowired private JdbcTemplate jdbc;

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM app_user WHERE email LIKE '%@stats.test'");
    }

    private UUID user(String name) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email, password_hash) VALUES (?, ?, ?)", id, name + "@stats.test", "x");
        return id;
    }

    private void login(UUID user, String utc) {
        jdbc.update("INSERT INTO login_event (id, user_id, created_at) VALUES (?, ?, ?::timestamptz)", UUID.randomUUID(),
                user, utc);
    }

    @Test
    void groupsByDayInSaoPauloZoneWithZeroFilledDays() {
        jdbc.update("DELETE FROM login_event");
        UUID a = user("a");
        UUID b = user("b");
        login(a, "2026-12-19T02:30:00Z"); // 18/12 23:30 em São Paulo
        login(a, "2026-12-19T15:00:00Z"); // 19/12
        login(b, "2026-12-19T16:00:00Z"); // 19/12
        login(b, "2026-12-17T15:00:00Z"); // 17/12

        AccessStatsRepository.Stats stats = repository.stats(LocalDate.parse("2026-12-19"), 14);

        assertEquals(LocalDate.parse("2026-12-17"), stats.since());
        assertEquals(4, stats.totalLogins());
        assertEquals(2, stats.totalPeople());
        assertEquals(14, stats.days().size());
        assertEquals(LocalDate.parse("2026-12-19"), stats.days().get(0).date());
        assertEquals(2, stats.days().get(0).logins() );
        assertEquals(2, stats.days().get(0).people());
        assertEquals(1, stats.days().get(1).logins());
        assertEquals(1, stats.days().get(1).people());
        assertEquals(1, stats.days().get(2).logins());
        assertEquals(0, stats.days().get(3).logins());
        assertEquals(LocalDate.parse("2026-12-06"), stats.days().get(13).date());
    }

    @Test
    void noEventsGivesEmptyStats() {
        jdbc.update("DELETE FROM login_event");
        AccessStatsRepository.Stats stats = repository.stats(LocalDate.parse("2026-12-19"), 14);
        assertEquals(0, stats.totalLogins());
        assertEquals(null, stats.since());
    }
}
