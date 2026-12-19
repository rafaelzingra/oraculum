package com.oraculum.backend.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.oraculum.backend.admin.AdminBlocks.Day;
import com.oraculum.backend.admin.AdminBlocks.Overview;
import com.oraculum.backend.admin.AdminSources.BudgetInfo;
import com.oraculum.backend.admin.AdminSources.BudgetSource;
import com.oraculum.backend.admin.AdminSources.DeployInfo;
import com.oraculum.backend.admin.AdminSources.DeploySource;
import com.oraculum.backend.admin.AdminSources.MetricsSource;
import com.oraculum.backend.admin.AdminSources.MonthUsage;
import com.oraculum.backend.admin.AdminSources.RequestTotals;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class AdminOverviewServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-19T12:00:00Z");

    private MetricsSource metrics;
    private DeploySource deploys;
    private BudgetSource budgets;
    private AccessStatsRepository access;
    private MutableClock clock;

    private static final class MutableClock extends Clock {
        Instant now = NOW;

        @Override public java.time.ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override public Instant instant() {
            return now;
        }
    }

    @BeforeEach
    void setUp() {
        metrics = mock(MetricsSource.class);
        deploys = mock(DeploySource.class);
        budgets = mock(BudgetSource.class);
        access = mock(AccessStatsRepository.class);
        clock = new MutableClock();
        when(metrics.requestTotals()).thenReturn(new RequestTotals(10000, 3, 100000, 100));
        when(metrics.monthUsage()).thenReturn(new MonthUsage(1200, 3, 216600));
        when(deploys.current()).thenReturn(new DeployInfo("42", Instant.parse("2026-12-18T22:10:00Z")));
        when(budgets.budget()).thenReturn(new BudgetInfo(0.12, 1.0));
        when(access.stats(LocalDate.parse("2026-12-19"), 14)).thenReturn(new AccessStatsRepository.Stats(
                LocalDate.parse("2026-12-19"), 40, 2, List.of(new Day(LocalDate.parse("2026-12-19"), 5, 2))));
    }

    private AdminOverviewService service() {
        return new AdminOverviewService(metrics, deploys, budgets, access, new AdminCache(clock), clock, "us-east-1");
    }

    @Test
    void allBlocksOkWithComputedValues() {
        Overview overview = service().overview();

        assertEquals("ok", overview.region().status());
        assertEquals("us-east-1", overview.region().value());
        assertEquals("42", overview.deploy().version());
        assertEquals(99.97, overview.availability().last24h());
        assertEquals(99.9, overview.availability().last30d());
        assertEquals(1200L, overview.lambda().invocations());
        assertEquals(3L, overview.lambda().errors());
        assertEquals(180.5, overview.lambda().avgDurationMs());
        assertNull(overview.lambda().coldStarts());
        assertEquals(0.12, overview.cost().spentUsd());
        assertEquals(40L, overview.access().totalLogins());
        assertEquals(NOW, overview.access().readAt());
    }

    @Test
    void failureInOneSourceKeepsTheOtherBlocksOk() {
        when(metrics.requestTotals()).thenThrow(new IllegalStateException("AccessDenied arn:aws:secret"));
        when(deploys.current()).thenThrow(new IllegalStateException("boom"));
        when(budgets.budget()).thenThrow(new IllegalStateException("boom"));

        Overview overview = service().overview();

        assertEquals("error", overview.availability().status());
        assertEquals("error", overview.deploy().status());
        assertEquals("error", overview.cost().status());
        assertEquals("unavailable", overview.availability().message());
        assertEquals("ok", overview.lambda().status());
        assertEquals("ok", overview.access().status());
        assertEquals("ok", overview.region().status());
    }

    @Test
    void accessFailureDoesNotAffectAws() {
        when(access.stats(LocalDate.parse("2026-12-19"), 14)).thenThrow(new IllegalStateException("db"));

        Overview overview = service().overview();

        assertEquals("error", overview.access().status());
        assertEquals("ok", overview.deploy().status());
        assertEquals("ok", overview.cost().status());
    }

    @Test
    void noRequestsOrInvocationsIsEmpty() {
        when(metrics.requestTotals()).thenReturn(new RequestTotals(0, 0, 0, 0));
        when(metrics.monthUsage()).thenReturn(new MonthUsage(0, 0, 0));
        when(access.stats(LocalDate.parse("2026-12-19"), 14))
                .thenReturn(new AccessStatsRepository.Stats(null, 0, 0, List.of()));

        Overview overview = service().overview();

        assertEquals("empty", overview.availability().status());
        assertNull(overview.availability().last24h());
        assertNull(overview.availability().last30d());
        assertEquals("empty", overview.lambda().status());
        assertEquals("empty", overview.access().status());
    }

    @Test
    void availabilityWithRequestsOnlyIn30DaysKeeps24hNull() {
        when(metrics.requestTotals()).thenReturn(new RequestTotals(0, 0, 200, 1));

        Overview overview = service().overview();

        assertEquals("ok", overview.availability().status());
        assertNull(overview.availability().last24h());
        assertEquals(99.5, overview.availability().last30d());
    }

    @Test
    void cacheDoesNotCallTheSourceTwiceInsideTheWindowAndRefreshesAfter() {
        AdminOverviewService service = service();
        service.overview();
        clock.now = NOW.plus(Duration.ofMinutes(9));
        service.overview();
        verify(deploys, times(1)).current();
        verify(metrics, times(1)).requestTotals();

        clock.now = NOW.plus(Duration.ofMinutes(10));
        service.overview();
        verify(deploys, times(2)).current();
    }

    @Test
    void failuresAreNotCached() {
        when(deploys.current()).thenThrow(new IllegalStateException("boom"))
                .thenReturn(new DeployInfo("43", NOW));
        AdminOverviewService service = service();

        assertEquals("error", service.overview().deploy().status());
        assertEquals("43", service.overview().deploy().version());
    }

    @Test
    void jsonHasNoEmailOrUserIdAndKeepsExplicitNulls() throws Exception {
        ObjectMapper mapper = new ObjectMapper().registerModule(new JavaTimeModule())
                .disable(com.fasterxml.jackson.databind.SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

        String json = mapper.writeValueAsString(service().overview());

        assertFalse(json.contains("@"));
        assertFalse(json.contains("email"));
        assertFalse(json.toLowerCase().contains("userid"));
        org.junit.jupiter.api.Assertions.assertTrue(json.contains("\"coldStarts\":null"));
        org.junit.jupiter.api.Assertions.assertTrue(json.contains("\"readAt\":\"2026-12-19T12:00:00Z\""));
        assertFalse(json.contains("\"message\""));
    }
}
