package com.oraculum.backend.pantry;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;

/** Agrupa linhas consecutivas por produto (uma linha por data de compra), compartilhado com as sugestões. */
public final class PantryGroups {
    /** Primeira linha do produto e suas datas de compra distintas, em ordem crescente. */
    public record Group<T>(T first, PantryRepository.Row row, List<LocalDate> dates,
                          Instant lastRegisteredAt) {
        public PantryEstimator.Adjustment adjustment() {
            return row.action() == null ? null : new PantryEstimator.Adjustment(row.action(), row.adjustedOn());
        }

        public PantryEstimator.Estimate estimate(LocalDate today) {
            return PantryEstimator.estimate(dates, adjustment(), today);
        }

        public boolean hidden(LocalDate today) {
            return PantryEstimator.isHidden(dates, adjustment(), row.removedAt(), lastRegisteredAt, today);
        }

        public LocalDate lastPurchase() {
            return dates.get(dates.size() - 1);
        }
    }

    private PantryGroups() {}

    public static <T> List<Group<T>> group(List<T> rows, Function<T, PantryRepository.Row> base) {
        List<Group<T>> result = new ArrayList<>();
        int start = 0;
        while (start < rows.size()) {
            PantryRepository.Row first = base.apply(rows.get(start));
            int end = start;
            List<LocalDate> dates = new ArrayList<>();
            Instant registered = null;
            while (end < rows.size() && base.apply(rows.get(end)).productId().equals(first.productId())) {
                PantryRepository.Row current = base.apply(rows.get(end));
                dates.add(current.purchaseDate());
                if (current.purchasedAt() != null && (registered == null || current.purchasedAt().isAfter(registered))) {
                    registered = current.purchasedAt();
                }
                end++;
            }
            result.add(new Group<>(rows.get(start), first, dates, registered));
            start = end;
        }
        return result;
    }
}
