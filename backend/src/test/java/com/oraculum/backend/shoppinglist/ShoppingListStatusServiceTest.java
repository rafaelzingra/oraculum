package com.oraculum.backend.shoppinglist;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class ShoppingListStatusServiceTest {
    private final ShoppingListRepository items = mock(ShoppingListRepository.class);
    private final FamilyRepository families = mock(FamilyRepository.class);
    private final ShoppingListService service = new ShoppingListService(items, families);
    private final UUID userId = UUID.randomUUID();
    private final UUID familyId = UUID.randomUUID();
    private final UUID itemId = UUID.randomUUID();
    private final ShoppingListItem completed = new ShoppingListItem(itemId, familyId, UUID.randomUUID(),
            "Milk", "Dairy", "litro", ShoppingListStatus.COMPLETED, false);

    @Test
    void updatesStatusAndReturnsTheScopedItem() {
        when(families.findByUserId(userId))
                .thenReturn(Optional.of(new Family(familyId, "Family", OffsetDateTime.now())));
        when(items.updateStatus(familyId, itemId, ShoppingListStatus.COMPLETED)).thenReturn(true);
        when(items.findByFamilyAndId(familyId, itemId)).thenReturn(Optional.of(completed));

        assertEquals(completed, service.updateStatus(userId, itemId, ShoppingListStatus.COMPLETED));
        verify(items).updateStatus(familyId, itemId, ShoppingListStatus.COMPLETED);
    }

    @Test
    void rejectsUnknownItemsAndRemovesOnlyWithinTheCurrentFamily() {
        when(families.findByUserId(userId))
                .thenReturn(Optional.of(new Family(familyId, "Family", OffsetDateTime.now())));
        when(items.updateStatus(familyId, itemId, ShoppingListStatus.COMPLETED)).thenReturn(false);
        assertThrows(FamilyOperationException.class,
                () -> service.updateStatus(userId, itemId, ShoppingListStatus.COMPLETED));

        when(items.delete(familyId, itemId)).thenReturn(true);
        service.remove(userId, itemId);
        verify(items).delete(familyId, itemId);
    }
}
