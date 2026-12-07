package com.oraculum.backend.product;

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
            service.create(user, "\u00a0  Green  Tea \ufeff", "  Hot  Drinks  ", unit);
            verify(products).create(family, "Green  Tea", "Hot  Drinks", unit);
        }
    }

    @Test
    void countsUnicodeCodePointsAtBothLimits() {
        service.create(user, "😀😀", "😀".repeat(50), "litro");
        verify(products).create(family, "😀😀", "😀".repeat(50), "litro");
        for (String value : new String[] {"", " ", "😀", "😀".repeat(51)}) {
            assertThrows(FamilyOperationException.class, () -> service.create(user, value, "Category", "litro"));
            assertThrows(FamilyOperationException.class, () -> service.create(user, "Name", value, "litro"));
        }
        assertThrows(FamilyOperationException.class, () -> service.create(user, null, "Category", "litro"));
        assertThrows(FamilyOperationException.class, () -> service.create(user, "Name", null, "litro"));
    }

    @Test
    void rejectsMissingOrInvalidUnitAndMissingFamily() {
        assertThrows(FamilyOperationException.class, () -> service.create(user, "Name", "Category", null));
        assertThrows(FamilyOperationException.class, () -> service.create(user, "Name", "Category", "pacote"));
        when(families.findByUserId(user)).thenReturn(Optional.empty());
        assertThrows(FamilyOperationException.class, () -> service.create(user, "Name", "Category", "unidade"));
        verify(products, never()).create(any(), anyString(), anyString(), anyString());
    }
}
