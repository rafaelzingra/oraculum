package com.oraculum.backend.pantry;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/** Estima o status de um produto a partir das datas de compra e de um ajuste manual (classe pura). */
public final class PantryEstimator {
    public static final String IN_STOCK = "in_stock";
    public static final String RUNNING_LOW = "running_low";
    public static final String OUT_OF_STOCK = "out_of_stock";
    public static final String RAN_OUT = "ran_out";
    public static final String STILL_HAVE = "still_have";

    private static final int DEFAULT_INTERVAL = 30;
    private static final int MAX_INTERVALS = 5;

    public record Adjustment(String action, LocalDate adjustedOn) {}

    public record Estimate(String status, boolean adjusted) {}

    private PantryEstimator() {}

    /** @param purchaseDates datas distintas em ordem crescente, ao menos uma. */
    public static Estimate estimate(List<LocalDate> purchaseDates, Adjustment adjustment, LocalDate today) {
        LocalDate last = purchaseDates.get(purchaseDates.size() - 1);
        int interval = interval(purchaseDates);
        boolean valid = adjustment != null && adjustment.adjustedOn().isAfter(last);
        if (valid && RAN_OUT.equals(adjustment.action())) {
            return new Estimate(OUT_OF_STOCK, true);
        }
        LocalDate reference = valid ? adjustment.adjustedOn() : last;
        long days = Math.max(0, ChronoUnit.DAYS.between(reference, today));
        String status;
        if (days * 4 < (long) interval * 3) {
            status = IN_STOCK;
        } else if (days * 4 < (long) interval * 5) {
            status = RUNNING_LOW;
        } else {
            status = OUT_OF_STOCK;
        }
        return new Estimate(status, valid);
    }

    static int interval(List<LocalDate> dates) {
        List<Long> gaps = new ArrayList<>();
        for (int i = 1; i < dates.size(); i++) {
            gaps.add(ChronoUnit.DAYS.between(dates.get(i - 1), dates.get(i)));
        }
        if (gaps.isEmpty()) {
            return DEFAULT_INTERVAL;
        }
        List<Long> recent = new ArrayList<>(gaps.subList(Math.max(0, gaps.size() - MAX_INTERVALS), gaps.size()));
        recent.sort(Long::compare);
        int size = recent.size();
        long median = size % 2 == 1 ? recent.get(size / 2)
                : (recent.get(size / 2 - 1) + recent.get(size / 2) + 1) / 2;
        return (int) Math.max(1, median);
    }
}
