package com.oraculum.backend.shoppinglist;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.pantry.PantryRepository;
import com.oraculum.backend.pantry.PantryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class ShoppingSuggestionServiceTest {
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 13);
    private final FamilyRepository families = mock(FamilyRepository.class);
    private final ShoppingSuggestionRepository repository = mock(ShoppingSuggestionRepository.class);
    private final UUID user = UUID.randomUUID();
    private final UUID family = UUID.randomUUID();
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-14T02:30:00Z"), PantryService.ZONE);
    private final ShoppingSuggestionService service = new ShoppingSuggestionService(families, repository, clock);
    private final List<ShoppingSuggestionRepository.Row> rows = new ArrayList<>();

    @BeforeEach
    void setUp() {
        when(families.findByUserId(user)).thenReturn(Optional.of(new Family(family, "F", null)));
        when(repository.findRows(family)).thenReturn(rows);
    }

    private UUID product(String name, int[] daysAgo, String action, Integer adjustedDaysAgo, Integer dismissedDaysAgo,
                         boolean inList) {
        return product(name, daysAgo, action, adjustedDaysAgo, dismissedDaysAgo, null, null, inList);
    }

    private UUID product(String name, int[] daysAgo, String action, Integer adjustedDaysAgo, Integer dismissedDaysAgo,
                         Instant dismissedAt, Instant finishedAt, boolean inList) {
        UUID id = UUID.randomUUID();
        for (int days : daysAgo) {
            rows.add(new ShoppingSuggestionRepository.Row(new PantryRepository.Row(id, name, "pantry_staples",
                    "quilograma", TODAY.minusDays(days), action,
                    adjustedDaysAgo == null ? null : TODAY.minusDays(adjustedDaysAgo), null, null),
                    dismissedDaysAgo == null ? null : TODAY.minusDays(dismissedDaysAgo), dismissedAt, finishedAt, inList));
        }
        return id;
    }

    @Test
    void runningLowAndOutOfStockAreSuggestedOutOfStockFirst() {
        product("Beans", new int[] {60, 30}, null, null, null, false);
        UUID rice = product("Rice", new int[] {90, 60}, null, null, null, false);
        product("Salt", new int[] {20, 5}, null, null, null, false);

        List<ShoppingSuggestionDtos.Suggestion> result = service.list(user);

        assertEquals(2, result.size());
        assertEquals(rice.toString(), result.get(0).productId());
        assertEquals("out_of_stock", result.get(0).reason());
        assertEquals("Beans", result.get(1).name());
        assertEquals("running_low", result.get(1).reason());
    }

    @Test
    void singlePurchaseOnlyCountsWhenTheUserSaidItRanOut() {
        product("Plain", new int[] {100}, null, null, null, false);
        product("StillHave", new int[] {100}, "still_have", 1, null, false);
        product("RanOut", new int[] {60}, "ran_out", 1, null, false);
        product("StaleRanOut", new int[] {5}, "ran_out", 10, null, false);

        List<ShoppingSuggestionDtos.Suggestion> result = service.list(user);

        assertEquals(1, result.size());
        assertEquals("RanOut", result.get(0).name());
        assertEquals("out_of_stock", result.get(0).reason());
    }

    @Test
    void productsOnTheListAreNotSuggested() {
        product("Listed", new int[] {90, 60}, null, null, null, true);
        assertEquals(0, service.list(user).size());
    }

    @Test
    void stillHaveRemovesTheSuggestion() {
        product("Rice", new int[] {90, 60}, "still_have", 1, null, false);
        assertEquals(0, service.list(user).size());
    }

    @Test
    void dismissalHoldsUntilALaterOrSameDayPurchase() {
        product("Dismissed", new int[] {90, 60}, null, null, 1, false);
        product("SameDay", new int[] {90, 60}, null, null, 60, false);
        product("OlderDismissal", new int[] {90, 60}, null, null, 70, false);

        List<ShoppingSuggestionDtos.Suggestion> result = service.list(user);

        assertEquals(List.of("OlderDismissal", "SameDay"), result.stream().map(s -> s.name()).toList());
    }

    private static final Instant NOW = Instant.parse("2026-12-14T02:30:00Z");

    private List<String> names() {
        return service.list(user).stream().map(s -> s.name() + ":" + s.reason()).toList();
    }

    @Test
    void recurringGapLimitIsFortyFiveDays() {
        assertEquals(true, ShoppingSuggestionService.isRecurring(List.of(TODAY.minusDays(90), TODAY.minusDays(45), TODAY)));
        assertEquals(false, ShoppingSuggestionService.isRecurring(List.of(TODAY.minusDays(91), TODAY.minusDays(45), TODAY)));
        assertEquals(false, ShoppingSuggestionService.isRecurring(List.of(TODAY.minusDays(45), TODAY)));
        assertEquals(false, ShoppingSuggestionService.isRecurring(List.of(TODAY.minusDays(46), TODAY.minusDays(23), TODAY.minusDays(23))
                .subList(0, 2)));
    }

    @Test
    void recurringProductInStockIsSuggestedWithRecurringReason() {
        product("Milk", new int[] {50, 25, 2}, null, null, null, false);
        assertEquals(List.of("Milk:recurring"), names());
    }

    @Test
    void recurringProductRunningLowKeepsStockReasonAndOrderPutsRecurringLast() {
        product("Zed", new int[] {50, 25, 2}, null, null, null, false);
        product("Beans", new int[] {60, 30, 28}, null, null, null, false);
        List<String> result = names();
        assertEquals("Beans:out_of_stock", result.get(0));
        assertEquals("Zed:recurring", result.get(result.size() - 1));
    }

    @Test
    void twoPurchasesAreNotRecurring() {
        product("Milk", new int[] {25, 2}, null, null, null, false);
        assertEquals(List.of(), names());
    }

    @Test
    void recurringHiddenWhenOnListOrDismissedAfterFinish() {
        product("Listed", new int[] {50, 25, 2}, null, null, null, true);
        product("Dismissed", new int[] {50, 25, 2}, null, null, null, NOW.minusSeconds(60), null, false);
        product("DismissedBeforeFinish", new int[] {50, 25, 2}, null, null, null, NOW.minusSeconds(60),
                NOW.minusSeconds(30), false);
        assertEquals(List.of("DismissedBeforeFinish:recurring"), names());
    }

    @Test
    void recurringDismissalWithoutTimestampFollowsDateRule() {
        product("Old", new int[] {50, 25, 2}, null, null, 5, false);
        product("New", new int[] {50, 25, 2}, null, null, 1, false);
        assertEquals(List.of("Old:recurring"), names());
    }

    @Test
    void recurringStillHaveHoldsUntilAFinishOnALaterDay() {
        product("Holds", new int[] {50, 25, 2}, "still_have", 1, null, null, NOW.minusSeconds(86400 * 3L), false);
        product("NoFinish", new int[] {50, 25, 2}, "still_have", 1, null, null, null, false);
        product("Expired", new int[] {50, 25, 2}, "still_have", 1, null, null, Instant.parse("2026-12-12T12:00:00Z"),
                false);
        product("SameDay", new int[] {50, 25, 2}, "still_have", 0, null, null, NOW, false);
        assertEquals(List.of("Expired:recurring", "SameDay:recurring"), names());
    }

    @Test
    void userWithoutFamilyIsRejected() {
        UUID loner = UUID.randomUUID();
        when(families.findByUserId(loner)).thenReturn(Optional.empty());
        assertThrows(FamilyOperationException.class, () -> service.list(loner));
    }

    @Test
    void dismissalUsesTodayInSaoPauloAndOnlyForFamilyProducts() {
        UUID product = UUID.randomUUID();
        when(repository.productBelongsToFamily(family, product)).thenReturn(true);

        service.dismiss(user, product);

        verify(repository).saveDismissal(family, product, TODAY);
    }

    @Test
    void dismissingUnknownProductWritesNothing() {
        UUID product = UUID.randomUUID();
        when(repository.productBelongsToFamily(family, product)).thenReturn(false);

        assertThrows(ShoppingSuggestionService.SuggestionProductNotFoundException.class,
                () -> service.dismiss(user, product));
        verify(repository, never()).saveDismissal(any(), any(), any());
    }
}
