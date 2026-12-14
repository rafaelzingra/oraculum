package com.oraculum.backend.shoppinglist;

import java.time.Clock;
import java.time.LocalDate;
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
            if (PantryEstimator.IN_STOCK.equals(estimate.status())) {
                continue;
            }
            LocalDate last = group.lastPurchase();
            PantryEstimator.Adjustment adjustment = group.adjustment();
            boolean ranOut = adjustment != null && PantryEstimator.RAN_OUT.equals(adjustment.action())
                    && adjustment.adjustedOn().isAfter(last);
            if (group.dates().size() == 1 && !ranOut) {
                continue;
            }
            LocalDate dismissed = group.first().dismissedOn();
            if (dismissed != null && dismissed.isAfter(last)) {
                continue;
            }
            var row = group.row();
            result.add(new ShoppingSuggestionDtos.Suggestion(row.productId().toString(), row.name(), row.category(),
                    row.unit(), estimate.status()));
        }
        result.sort(Comparator.comparing((ShoppingSuggestionDtos.Suggestion s) ->
                        PantryEstimator.OUT_OF_STOCK.equals(s.reason()) ? 0 : 1)
                .thenComparing(ShoppingSuggestionDtos.Suggestion::name)
                .thenComparing(ShoppingSuggestionDtos.Suggestion::productId));
        return result;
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
                .orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true));
    }

    /** Produto de outra família ou inexistente. */
    public static class SuggestionProductNotFoundException extends RuntimeException {
        public SuggestionProductNotFoundException() {
            super("Produto não encontrado.");
        }
    }
}
