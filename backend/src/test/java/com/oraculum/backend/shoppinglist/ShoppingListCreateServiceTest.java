package com.oraculum.backend.shoppinglist;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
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
class ShoppingListCreateServiceTest {
    private final ShoppingListRepository items = mock(ShoppingListRepository.class);
    private final FamilyRepository families = mock(FamilyRepository.class);
    private final ShoppingListService service = new ShoppingListService(items, families);
    private final UUID userId = UUID.randomUUID();
    private final UUID familyId = UUID.randomUUID();
    private final UUID productId = UUID.randomUUID();
    private final ShoppingListItem item = new ShoppingListItem(UUID.randomUUID(), familyId, productId,
            "Milk", "Dairy", "litro", ShoppingListStatus.NECESSARY, false);

    @Test
    void addsProductForAuthenticatedFamilyAndReturnsPersistedItem() {
        when(families.findByUserId(userId))
                .thenReturn(Optional.of(new Family(familyId, "Family", OffsetDateTime.now())));
        when(items.productBelongsToFamily(familyId, productId)).thenReturn(true);
        when(items.insertIfMissing(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(familyId),
                org.mockito.ArgumentMatchers.eq(productId), org.mockito.ArgumentMatchers.eq(userId))).thenReturn(true);
        when(items.findByFamilyAndProduct(familyId, productId)).thenReturn(Optional.of(item));

        ShoppingListService.AddResult result = service.add(userId, productId);

        assertTrue(result.created());
        assertEquals(item, result.item());
    }

    @Test
    void keepsAnExistingItemWhenDuplicateAddIsRequested() {
        when(families.findByUserId(userId))
                .thenReturn(Optional.of(new Family(familyId, "Family", OffsetDateTime.now())));
        when(items.productBelongsToFamily(familyId, productId)).thenReturn(true);
        when(items.insertIfMissing(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(familyId),
                org.mockito.ArgumentMatchers.eq(productId), org.mockito.ArgumentMatchers.eq(userId))).thenReturn(false);
        when(items.findByFamilyAndProduct(familyId, productId)).thenReturn(Optional.of(item));

        ShoppingListService.AddResult result = service.add(userId, productId);

        assertFalse(result.created());
        assertEquals(item, result.item());
    }

    @Test
    void rejectsProductsOutsideFamilyAndAccountsWithoutFamily() {
        when(families.findByUserId(userId))
                .thenReturn(Optional.of(new Family(familyId, "Family", OffsetDateTime.now())));
        when(items.productBelongsToFamily(familyId, productId)).thenReturn(false);
        assertThrows(FamilyOperationException.class, () -> service.add(userId, productId));
        verify(items, org.mockito.Mockito.never())
                .insertIfMissing(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(),
                        org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());

        when(families.findByUserId(userId)).thenReturn(Optional.empty());
        assertThrows(FamilyOperationException.class, () -> service.add(userId, productId));
    }
}
