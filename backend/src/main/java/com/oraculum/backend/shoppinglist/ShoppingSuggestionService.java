package com.oraculum.backend.shoppinglist;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.pantry.PantryEstimator;
import com.oraculum.backend.pantry.PantryGroups;
import com.oraculum.backend.pantry.PantryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class ShoppingSuggestionService {
    static final String RECURRING = "recurring";
    static final int RECURRING_MAX_GAP_DAYS = 45;

    private final FamilyRepository families;
    private final ShoppingSuggestionRepository repository;
    private final Clock clock;

    @Autowired
    public ShoppingSuggestionService(FamilyRepository families, ShoppingSuggestionRepository repository) {
        this(families, repository, Clock.system(PantryService.ZONE));
    }

    ShoppingSuggestionService(FamilyRepository families, ShoppingSuggestionRepository repository, Clock clock) {
        this.families = families;
        this.repository = repository;
        this.clock = clock;
    }

    public List<ShoppingSuggestionDtos.Suggestion> list(UUID userId) {
        UUID familyId = requireFamily(userId).id();
        LocalDate today = LocalDate.now(clock);
        List<ShoppingSuggestionDtos.Suggestion> result = new ArrayList<>();
        for (PantryGroups.Group<ShoppingSuggestionRepository.Row> group
                : PantryGroups.group(repository.findRows(familyId), ShoppingSuggestionRepository.Row::pantry)) {
            if (group.hidden(today) || group.first().inList()) {
                continue;
            }
            PantryEstimator.Estimate estimate = group.estimate(today);
            LocalDate last = group.lastPurchase();
            PantryEstimator.Adjustment adjustment = group.adjustment();
            String reason = estimate.status();
            if (isRecurring(group.dates())) {
                if (recurringDismissed(group.first(), last) || recurringStillHave(group.first(), adjustment, last)) {
                    continue;
                }
                if (PantryEstimator.IN_STOCK.equals(reason)) {
                    reason = RECURRING;
                }
            } else {
                if (PantryEstimator.IN_STOCK.equals(reason)) {
                    continue;
                }
                boolean ranOut = adjustment != null && PantryEstimator.RAN_OUT.equals(adjustment.action())
                        && adjustment.adjustedOn().isAfter(last);
                if (group.dates().size() == 1 && !ranOut) {
                    continue;
                }
                LocalDate dismissed = group.first().dismissedOn();
                if (dismissed != null && dismissed.isAfter(last)) {
                    continue;
                }
            }
            var row = group.row();
            result.add(new ShoppingSuggestionDtos.Suggestion(row.productId().toString(), row.name(), row.category(),
                    row.unit(), reason));
        }
        result.sort(Comparator.comparing((ShoppingSuggestionDtos.Suggestion s) ->
                        order(s.reason()))
                .thenComparing(ShoppingSuggestionDtos.Suggestion::name)
                .thenComparing(ShoppingSuggestionDtos.Suggestion::productId));
        return result;
    }

    private static int order(String reason) {
        if (PantryEstimator.OUT_OF_STOCK.equals(reason)) {
            return 0;
        }
        return RECURRING.equals(reason) ? 2 : 1;
    }

    /** Pelo menos três datas distintas e, nas três últimas, intervalos de no máximo 45 dias. */
    static boolean isRecurring(List<LocalDate> dates) {
        int n = dates.size();
        if (n < 3) {
            return false;
        }
        return ChronoUnit.DAYS.between(dates.get(n - 2), dates.get(n - 1)) <= RECURRING_MAX_GAP_DAYS
                && ChronoUnit.DAYS.between(dates.get(n - 3), dates.get(n - 2)) <= RECURRING_MAX_GAP_DAYS;
    }

    private static boolean recurringDismissed(ShoppingSuggestionRepository.Row row, LocalDate last) {
        if (row.dismissedAt() != null) {
            return row.finishedAt() == null || row.dismissedAt().isAfter(row.finishedAt());
        }
        return row.dismissedOn() != null && row.dismissedOn().isAfter(last);
    }

    private static boolean recurringStillHave(ShoppingSuggestionRepository.Row row,
                                              PantryEstimator.Adjustment adjustment, LocalDate last) {
        if (adjustment == null || !PantryEstimator.STILL_HAVE.equals(adjustment.action())
                || !adjustment.adjustedOn().isAfter(last)) {
            return false;
        }
        return row.finishedAt() == null
                || adjustment.adjustedOn().isAfter(row.finishedAt().atZone(PantryService.ZONE).toLocalDate());
    }

    /** Cria ou substitui a dispensa do produto com a data de hoje. */
    public void dismiss(UUID userId, UUID productId) {
        UUID familyId = requireFamily(userId).id();
        if (!repository.productBelongsToFamily(familyId, productId)) {
            throw new SuggestionProductNotFoundException();
        }
        repository.saveDismissal(familyId, productId, LocalDate.now(clock));
    }

    private Family requireFamily(UUID userId) {
        return families.findByUserId(userId)
                .orElseThrow(() -> new FamilyOperationException("family.not_found", true));
    }

    /** Produto de outra família ou inexistente. */
    public static class SuggestionProductNotFoundException extends RuntimeException {
        public SuggestionProductNotFoundException() {
            super("product.not_found");
        }
    }
}
