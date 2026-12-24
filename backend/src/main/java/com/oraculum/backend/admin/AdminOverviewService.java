package com.oraculum.backend.admin;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.function.Supplier;

import com.oraculum.backend.admin.AdminBlocks.Access;
import com.oraculum.backend.admin.AdminBlocks.Availability;
import com.oraculum.backend.admin.AdminBlocks.Cost;
import com.oraculum.backend.admin.AdminBlocks.Deploy;
import com.oraculum.backend.admin.AdminBlocks.Lambda;
import com.oraculum.backend.admin.AdminBlocks.Overview;
import com.oraculum.backend.admin.AdminBlocks.Region;
import com.oraculum.backend.admin.AdminSources.BudgetInfo;
import com.oraculum.backend.admin.AdminSources.BudgetSource;
import com.oraculum.backend.admin.AdminSources.DeployInfo;
import com.oraculum.backend.admin.AdminSources.DeploySource;
import com.oraculum.backend.admin.AdminSources.MetricsSource;
import com.oraculum.backend.admin.AdminSources.MonthUsage;
import com.oraculum.backend.admin.AdminSources.RequestTotals;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Feature 052: monta os seis blocos do painel. Cada bloco tem a sua própria fonte, o seu cache e o seu
 * {@code try/catch}: a falha de um vira {@code status: error} nele e não derruba os outros.
 */
@Service
public class AdminOverviewService {
    private static final Logger log = LoggerFactory.getLogger(AdminOverviewService.class);
    private static final String ERROR_MESSAGE = "unavailable";
    private static final int ACCESS_DAYS = 14;

    private final MetricsSource metrics;
    private final DeploySource deploys;
    private final BudgetSource budgets;
    private final AccessStatsRepository access;
    private final AdminCache cache;
    private final Clock clock;
    private final String region;

    @Autowired
    public AdminOverviewService(MetricsSource metrics, DeploySource deploys, BudgetSource budgets,
                                AccessStatsRepository access, AdminCache cache,
                                @Value("${AWS_REGION:}") String region) {
        this(metrics, deploys, budgets, access, cache, Clock.systemUTC(), region);
    }

    AdminOverviewService(MetricsSource metrics, DeploySource deploys, BudgetSource budgets,
                         AccessStatsRepository access, AdminCache cache, Clock clock, String region) {
        this.metrics = metrics;
        this.deploys = deploys;
        this.budgets = budgets;
        this.access = access;
        this.cache = cache;
        this.clock = clock;
        this.region = region;
    }

    public Overview overview() {
        return new Overview(region(), deploy(), availability(), lambda(), cost(), access());
    }

    private Region region() {
        Instant now = clock.instant();
        if (region == null || region.isBlank()) {
            return new Region(AdminBlocks.EMPTY, now, null, null);
        }
        return new Region(AdminBlocks.OK, now, null, region);
    }

    private Deploy deploy() {
        return block("deploy", () -> {
            DeployInfo info = deploys.current();
            return new Deploy(AdminBlocks.OK, clock.instant(), null, info.version(), info.deployedAt());
        }, (status, at, message) -> new Deploy(status, at, message, null, null));
    }

    private Availability availability() {
        return block("availability", () -> {
            RequestTotals totals = metrics.requestTotals();
            Double last24h = percentage(totals.requests24h(), totals.errors24h());
            Double last30d = percentage(totals.requests30d(), totals.errors30d());
            String status = last24h == null && last30d == null ? AdminBlocks.EMPTY : AdminBlocks.OK;
            return new Availability(status, clock.instant(), null, last24h, last30d);
        }, (status, at, message) -> new Availability(status, at, message, null, null));
    }

    private Lambda lambda() {
        return block("lambda", () -> {
            MonthUsage usage = metrics.monthUsage();
            long invocations = Math.round(usage.invocations());
            if (invocations == 0) {
                return new Lambda(AdminBlocks.EMPTY, clock.instant(), null, null, null, null, null);
            }
            double average = Math.round(usage.durationSumMs() / usage.invocations() * 10.0) / 10.0;
            return new Lambda(AdminBlocks.OK, clock.instant(), null, invocations, Math.round(usage.errors()),
                    average, null);
        }, (status, at, message) -> new Lambda(status, at, message, null, null, null, null));
    }

    private Cost cost() {
        return block("cost", () -> {
            BudgetInfo info = budgets.budget();
            return new Cost(AdminBlocks.OK, clock.instant(), null, info.spentUsd(), info.limitUsd());
        }, (status, at, message) -> new Cost(status, at, message, null, null));
    }

    private Access access() {
        return block("access", () -> {
            AccessStatsRepository.Stats stats = access.stats(clock.instant().atZone(ZoneId.of(AccessStatsRepository.ZONE))
                    .toLocalDate(), ACCESS_DAYS);
            if (stats.totalLogins() == 0) {
                return new Access(AdminBlocks.EMPTY, clock.instant(), null, null, null, null, null);
            }
            return new Access(AdminBlocks.OK, clock.instant(), null, stats.since(), stats.totalLogins(),
                    stats.totalPeople(), stats.days());
        }, (status, at, message) -> new Access(status, at, message, null, null, null, null));
    }

    /** 100 * (1 - 5xx / requisições), com 2 casas; {@code null} sem requisições. */
    static Double percentage(double requests, double errors) {
        if (requests <= 0) {
            return null;
        }
        return Math.round(100.0 * (1.0 - errors / requests) * 100.0) / 100.0;
    }

    private interface Failed<T> {
        T build(String status, Instant at, String message);
    }

    private <T> T block(String key, Supplier<T> loader, Failed<T> failed) {
        try {
            return cache.get(key, loader);
        } catch (RuntimeException exception) {
            log.warn("Bloco {} do painel de administração indisponível: {}", key, exception.toString());
            return failed.build(AdminBlocks.ERROR, clock.instant(), ERROR_MESSAGE);
        }
    }
}
