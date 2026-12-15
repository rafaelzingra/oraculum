package com.oraculum.backend.pantry;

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
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class PantryServiceTest {
    private final FamilyRepository families = mock(FamilyRepository.class);
    private final PantryRepository repository = mock(PantryRepository.class);
    private final UUID user = UUID.randomUUID();
    private final UUID family = UUID.randomUUID();
    private final UUID product = UUID.randomUUID();
    /** 02:30 UTC do dia 14 ainda é dia 13 em São Paulo. */
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-14T02:30:00Z"), PantryService.ZONE);
    private final PantryService service = new PantryService(families, repository, clock);

    private PantryRepository.Row row(LocalDate purchase, String action, LocalDate adjustedOn) {
        return new PantryRepository.Row(product, "Rice", "pantry_staples", "quilograma", purchase, action, adjustedOn, null,
                null);
    }

    @Test
    void adjustmentUsesTodayInSaoPauloAndReturnsTheUpdatedItem() {
        when(families.findByUserId(user)).thenReturn(Optional.of(new Family(family, "F", null)));
        LocalDate today = LocalDate.of(2026, 12, 13);
        when(repository.findRows(family, product)).thenReturn(List.of(row(today.minusDays(40), null, null)))
                .thenReturn(List.of(row(today.minusDays(40), "still_have", today)));

        PantryDtos.ItemResponse response = service.adjust(user, product, "still_have");

        verify(repository).saveAdjustment(family, product, "still_have", today);
        assertEquals("in_stock", response.status());
        assertEquals(true, response.adjusted());
    }

    @Test
    void unknownProductAndInvalidActionWriteNothing() {
        when(families.findByUserId(user)).thenReturn(Optional.of(new Family(family, "F", null)));
        when(repository.findRows(family, product)).thenReturn(List.of());
        assertThrows(PantryService.PantryNotFoundException.class, () -> service.adjust(user, product, "ran_out"));
        assertThrows(FamilyOperationException.class, () -> service.adjust(user, product, "other"));
        verify(repository, never()).saveAdjustment(any(), any(), any(), any());
    }
}
