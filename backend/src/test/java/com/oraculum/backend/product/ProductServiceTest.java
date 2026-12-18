package com.oraculum.backend.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class ProductServiceTest {
    private final FamilyRepository families = mock(FamilyRepository.class);
    private final ProductRepository products = mock(ProductRepository.class);
    private final ProductService service = new ProductService(products, families);
    private final UUID user = UUID.randomUUID();
    private final UUID family = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        when(families.findByUserId(user)).thenReturn(Optional.of(new Family(family, "Family", OffsetDateTime.now())));
    }

    @Test
    void trimsOnlyOuterSpacesAndAcceptsEveryUnit() {
        for (String unit : new String[] {"unidade", "grama", "quilograma", "mililitro", "litro"}) {
            service.create(user, "\u00a0  Green  Tea \ufeff", "beverages", unit);
            verify(products).create(family, "Green  Tea", "beverages", unit);
        }
    }

    @Test
    void countsUnicodeCodePointsAtBothLimits() {
        service.create(user, "😀😀", "other", "litro");
        verify(products).create(family, "😀😀", "other", "litro");
        for (String value : new String[] {"", " ", "😀", "😀".repeat(51)}) {
            assertThrows(FamilyOperationException.class, () -> service.create(user, value, "other", "litro"));
        }
        assertThrows(FamilyOperationException.class, () -> service.create(user, null, "other", "litro"));
    }

    @Test
    void acceptsOnlyTheExactCategoryCodes() {
        for (String category : ProductService.CATEGORIES) {
            service.create(user, "Name", category, "litro");
            verify(products).create(family, "Name", category, "litro");
        }
        assertEquals(13, ProductService.CATEGORIES.size());
        for (String value : new String[] {"", " other", "Other", "Cleaning", "limpeza", "Food", "Category"}) {
            assertThrows(FamilyOperationException.class, () -> service.create(user, "Name", value, "litro"));
        }
        assertThrows(FamilyOperationException.class, () -> service.create(user, "Name", null, "litro"));
    }

    @Test
    void rejectsMissingOrInvalidUnitAndMissingFamily() {
        assertThrows(FamilyOperationException.class, () -> service.create(user, "Name", "other", null));
        assertThrows(FamilyOperationException.class, () -> service.create(user, "Name", "other", "pacote"));
        when(families.findByUserId(user)).thenReturn(Optional.empty());
        assertThrows(FamilyOperationException.class, () -> service.create(user, "Name", "other", "unidade"));
        verify(products, never()).create(any(), anyString(), anyString(), anyString());
    }
}
