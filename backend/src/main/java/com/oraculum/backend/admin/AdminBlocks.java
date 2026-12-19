package com.oraculum.backend.admin;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Feature 052: blocos da resposta de {@code GET /admin/overview}. Nenhum traz e-mail nem id de usuário. */
public final class AdminBlocks {
    public static final String OK = "ok";
    public static final String EMPTY = "empty";
    public static final String ERROR = "error";

    private AdminBlocks() {
    }

    public record Region(String status, Instant readAt, @JsonInclude(JsonInclude.Include.NON_NULL) String message,
                         String value) {
    }

    public record Deploy(String status, Instant readAt, @JsonInclude(JsonInclude.Include.NON_NULL) String message,
                         String version, Instant deployedAt) {
    }

    public record Availability(String status, Instant readAt, @JsonInclude(JsonInclude.Include.NON_NULL) String message,
                               Double last24h, Double last30d) {
    }

    public record Lambda(String status, Instant readAt, @JsonInclude(JsonInclude.Include.NON_NULL) String message,
                         Long invocations, Long errors, Double avgDurationMs, Long coldStarts) {
    }

    public record Cost(String status, Instant readAt, @JsonInclude(JsonInclude.Include.NON_NULL) String message,
                       Double spentUsd, Double limitUsd) {
    }

    public record Day(LocalDate date, long logins, long people) {
    }

    public record Access(String status, Instant readAt, @JsonInclude(JsonInclude.Include.NON_NULL) String message,
                         LocalDate since, Long totalLogins, Long totalPeople, List<Day> days) {
    }

    public record Overview(Region region, Deploy deploy, Availability availability, Lambda lambda, Cost cost,
                           Access access) {
    }
}
