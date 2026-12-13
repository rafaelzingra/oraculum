package com.oraculum.backend.pantry;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class PantryEstimatorTest {
    private static final LocalDate LAST = LocalDate.of(2026, 12, 1);

    private static List<LocalDate> every(int gap, int count) {
        LocalDate[] dates = new LocalDate[count];
        for (int i = 0; i < count; i++) {
            dates[i] = LAST.minusDays((long) gap * (count - 1 - i));
        }
        return List.of(dates);
    }

    private static String status(List<LocalDate> dates, PantryEstimator.Adjustment adjustment, int daysAfterLast) {
        return PantryEstimator.estimate(dates, adjustment, LAST.plusDays(daysAfterLast)).status();
    }

    @Test
    void singlePurchaseUsesThirtyDays() {
        List<LocalDate> one = List.of(LAST);
        assertEquals("in_stock", status(one, null, 22));
        assertEquals("running_low", status(one, null, 23));
        assertEquals("running_low", status(one, null, 37));
        assertEquals("out_of_stock", status(one, null, 38));
    }

    @Test
    void ratioBoundariesWithInterval() {
        List<LocalDate> dates = every(10, 2);
        assertEquals("in_stock", status(dates, null, 7));
        assertEquals("running_low", status(dates, null, 8));
        assertEquals("running_low", status(dates, null, 12));
        assertEquals("out_of_stock", status(dates, null, 13));
    }

    @Test
    void sameDayAndFutureDate() {
        assertEquals("in_stock", status(every(10, 2), null, 0));
        assertEquals("in_stock", status(every(10, 2), null, -5));
    }

    @Test
    void medianOddAndEven() {
        List<LocalDate> odd = List.of(LAST.minusDays(30), LAST.minusDays(20), LAST.minusDays(18), LAST);
        assertEquals(10, PantryEstimator.interval(odd));
        assertEquals(15, PantryEstimator.interval(List.of(LAST.minusDays(30), LAST.minusDays(20), LAST)));
        List<LocalDate> uneven = List.of(LAST.minusDays(13), LAST.minusDays(10), LAST.minusDays(0));
        assertEquals(7, PantryEstimator.interval(uneven));
        assertEquals(1, PantryEstimator.interval(List.of(LAST.minusDays(1), LAST)));
        assertEquals(30, PantryEstimator.interval(List.of(LAST)));
    }

    @Test
    void usesOnlyLastFiveIntervals() {
        List<LocalDate> dates = List.of(LAST.minusDays(105), LAST.minusDays(100), LAST.minusDays(80),
                LAST.minusDays(60), LAST.minusDays(40), LAST.minusDays(20), LAST);
        assertEquals(20, PantryEstimator.interval(dates));
    }

    @Test
    void ranOutAdjustmentIsValidAfterLastPurchase() {
        var adjustment = new PantryEstimator.Adjustment("ran_out", LAST.plusDays(1));
        var estimate = PantryEstimator.estimate(every(10, 2), adjustment, LAST.plusDays(1));
        assertEquals("out_of_stock", estimate.status());
        assertEquals(true, estimate.adjusted());
    }

    @Test
    void purchaseOnSameDayOrAfterAdjustmentInvalidatesIt() {
        var adjustment = new PantryEstimator.Adjustment("ran_out", LAST);
        var estimate = PantryEstimator.estimate(every(10, 2), adjustment, LAST);
        assertEquals("in_stock", estimate.status());
        assertEquals(false, estimate.adjusted());
        var older = new PantryEstimator.Adjustment("ran_out", LAST.minusDays(2));
        assertEquals(false, PantryEstimator.estimate(every(10, 2), older, LAST).adjusted());
    }

    @Test
    void stillHaveRestartsCount() {
        var adjustment = new PantryEstimator.Adjustment("still_have", LAST.plusDays(20));
        List<LocalDate> dates = every(10, 2);
        var fresh = PantryEstimator.estimate(dates, adjustment, LAST.plusDays(20));
        assertEquals("in_stock", fresh.status());
        assertEquals(true, fresh.adjusted());
        assertEquals("running_low", PantryEstimator.estimate(dates, adjustment, LAST.plusDays(28)).status());
        assertEquals("out_of_stock", PantryEstimator.estimate(dates, adjustment, LAST.plusDays(33)).status());
    }
}
