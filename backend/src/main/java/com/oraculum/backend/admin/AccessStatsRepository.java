package com.oraculum.backend.admin;

import java.sql.Date;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.oraculum.backend.admin.AdminBlocks.Day;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Feature 052: contagens de login por dia (fuso de São Paulo). Só números; nenhum e-mail nem id sai daqui. */
@Repository
public class AccessStatsRepository {
    static final String ZONE = "America/Sao_Paulo";

    public record Stats(LocalDate since, long totalLogins, long totalPeople, List<Day> days) {
    }

    private final JdbcTemplate jdbcTemplate;

    public AccessStatsRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /** Últimos {@code dayCount} dias até {@code today}, em ordem decrescente; dias sem login com zeros. */
    public Stats stats(LocalDate today, int dayCount) {
        Map<String, Object> totals = jdbcTemplate.queryForMap(
                "SELECT COUNT(*) AS logins, COUNT(DISTINCT user_id) AS people,"
                        + " MIN((created_at AT TIME ZONE '" + ZONE + "')::date) AS since FROM login_event");
        long logins = ((Number) totals.get("logins")).longValue();
        if (logins == 0) {
            return new Stats(null, 0, 0, List.of());
        }
        LocalDate first = today.minusDays(dayCount - 1L);
        Map<LocalDate, Day> perDay = jdbcTemplate.query(
                "SELECT (created_at AT TIME ZONE '" + ZONE + "')::date AS day, COUNT(*) AS logins,"
                        + " COUNT(DISTINCT user_id) AS people FROM login_event"
                        + " WHERE (created_at AT TIME ZONE '" + ZONE + "')::date >= ? GROUP BY 1",
                (rs, rowNum) -> new Day(rs.getDate("day").toLocalDate(), rs.getLong("logins"), rs.getLong("people")),
                Date.valueOf(first)).stream().collect(Collectors.toMap(Day::date, Function.identity()));
        List<Day> days = new ArrayList<>();
        for (int i = 0; i < dayCount; i++) {
            LocalDate date = today.minusDays(i);
            days.add(perDay.getOrDefault(date, new Day(date, 0, 0)));
        }
        return new Stats(((Date) totals.get("since")).toLocalDate(), logins,
                ((Number) totals.get("people")).longValue(), days);
    }
}
