package com.oraculum.backend.pantry;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class PantryServiceTest {
    @Test
    void validatesQuantitiesWithExactDecimalPrecision() {
        assertEquals(new BigDecimal("0.001"), PantryService.quantity("0.001"));
        assertEquals(new BigDecimal("1.500"), PantryService.quantity("1.5"));
        assertEquals(new BigDecimal("999999.999"), PantryService.quantity("999999.999"));
        for (String value : new String[] {"0", "-1", "1.0000", "1000000", "1e2", ".1", "1.", "1,5", " 1", ""}) {
            assertThrows(FamilyOperationException.class, () -> PantryService.quantity(value), value);
        }
    }

    @Test
    void preservesRepeatedEntriesAndResolvesFamilyFromAuthenticatedUser() {
        var families = mock(FamilyRepository.class);
        var pantry = mock(PantryRepository.class);
        var service = new PantryService(families, pantry);
        UUID user = UUID.randomUUID();
        UUID family = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        var product = new PantryRepository.Product(productId, "Milk", "dairy_eggs_deli", "litro");
        when(families.findByUserId(user))
                .thenReturn(Optional.of(new Family(family, "Family", OffsetDateTime.now())));
        when(pantry.findProduct(family, productId)).thenReturn(Optional.of(product));
        when(pantry.createEntry(any(), eq(family), eq(productId), any())).thenAnswer(invocation -> {
            UUID id = invocation.getArgument(0);
            BigDecimal quantity = invocation.getArgument(3);
            return new PantryRepository.Entry(id, productId, quantity, OffsetDateTime.now());
        });

        var first = service.create(user, new PantryService.CreateRequest(productId, "1.5"));
        var second = service.create(user, new PantryService.CreateRequest(productId, "1.5"));

        assertNotEquals(first.id(), second.id());
        assertEquals("1.500", first.quantity());
        assertEquals("1.500", second.quantity());
        verify(pantry, times(2)).createEntry(any(), eq(family), eq(productId), any());
    }

    @Test
    void rejectsProductsUnavailableToFamilyAndMissingFamily() {
        var families = mock(FamilyRepository.class);
        var pantry = mock(PantryRepository.class);
        var service = new PantryService(families, pantry);
        UUID user = UUID.randomUUID();
        UUID family = UUID.randomUUID();
        UUID product = UUID.randomUUID();
        when(families.findByUserId(user))
                .thenReturn(Optional.of(new Family(family, "Family", OffsetDateTime.now())));

        assertThrows(FamilyOperationException.class,
                () -> service.create(user, new PantryService.CreateRequest(product, "1")));
        when(families.findByUserId(user)).thenReturn(Optional.empty());
        assertThrows(FamilyOperationException.class,
                () -> service.create(user, new PantryService.CreateRequest(product, "1")));
    }
}
