package com.oraculum.backend.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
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
    private final com.oraculum.backend.receipt.DescriptionNormalizer normalizer =
            mock(com.oraculum.backend.receipt.DescriptionNormalizer.class);
    private final ProductService service = new ProductService(products, families, normalizer);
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

    private Product provisional(String name, String category) {
        return new Product(UUID.randomUUID(), family, name, category, "unidade", true);
    }

    @Test
    void quickCreatesProvisionalAndReusesByNameKey() {
        var existing = new Product(UUID.randomUUID(), family, "Pão Francês", "bakery", "unidade", false);
        when(products.findByFamilyId(family)).thenReturn(java.util.List.of(existing));
        var created = provisional("Tomate", "other");
        when(products.createProvisional(family, "Tomate", "other")).thenReturn(created);

        var reused = service.quick(user, "  pao   frances ", null);
        assertEquals(false, reused.created());
        assertEquals(existing, reused.product());
        verify(products, never()).createProvisional(any(), eq("pao   frances"), anyString());

        var result = service.quick(user, " Tomate ", null);
        assertEquals(true, result.created());
        assertEquals(created, result.product());
        verify(families, org.mockito.Mockito.times(2)).lockFamily(family);
    }

    @Test
    void quickRejectsInvalidNameAndCategory() {
        for (String value : new String[] {"", "a", "x".repeat(51)}) {
            assertThrows(FamilyOperationException.class, () -> service.quick(user, value, null));
        }
        assertThrows(FamilyOperationException.class, () -> service.quick(user, "Tomate", "Food"));
        verify(products, never()).createProvisional(any(), anyString(), anyString());
    }

    @Test
    void suggestCategoryAppliesOnceAndIgnoresFailuresAndOtherCategory() {
        var product = provisional("Tomate", "other");
        when(products.find(family, product.id())).thenReturn(Optional.of(product));
        when(products.claimAiTry(family, product.id())).thenReturn(true, false);
        when(normalizer.normalize(any(), any())).thenReturn(java.util.Map.of("TOMATE",
                new com.oraculum.backend.receipt.DescriptionNormalizer.Normalized("Tomate", "produce")));
        service.suggestCategory(user, product.id());
        verify(products).updateCategoryIfProvisional(family, product.id(), "produce");

        service.suggestCategory(user, product.id());
        verify(normalizer, org.mockito.Mockito.times(1)).normalize(any(), any());
    }

    @Test
    void suggestCategoryIgnoresOtherAiFailureAndNonProvisional() {
        var product = provisional("Tomate", "other");
        when(products.find(family, product.id())).thenReturn(Optional.of(product));
        when(products.claimAiTry(family, product.id())).thenReturn(true);
        when(normalizer.normalize(any(), any())).thenReturn(java.util.Map.of("TOMATE",
                new com.oraculum.backend.receipt.DescriptionNormalizer.Normalized("Tomate", "other")));
        service.suggestCategory(user, product.id());
        when(normalizer.normalize(any(), any())).thenThrow(new IllegalStateException("down"));
        service.suggestCategory(user, product.id());
        verify(products, never()).updateCategoryIfProvisional(any(), any(), anyString());

        var edited = new Product(UUID.randomUUID(), family, "Leite", "other", "litro", false);
        when(products.find(family, edited.id())).thenReturn(Optional.of(edited));
        assertEquals(edited, service.suggestCategory(user, edited.id()));
        verify(products, never()).claimAiTry(family, edited.id());
    }

    @Test
    void completeAppliesOnlyToProvisionalAndValidates() {
        var product = provisional("Tomate", "other");
        when(products.findForUpdate(family, product.id())).thenReturn(Optional.of(product));
        var done = service.complete(user, product.id(), "quilograma", "produce");
        assertEquals(new Product(product.id(), family, "Tomate", "produce", "quilograma", false), done);
        verify(products).updateIfProvisional(family, product.id(), "quilograma", "produce");

        var edited = new Product(UUID.randomUUID(), family, "Leite", "dairy_eggs_deli", "litro", false);
        when(products.findForUpdate(family, edited.id())).thenReturn(Optional.of(edited));
        assertEquals(edited, service.complete(user, edited.id(), "grama", null));
        verify(products, never()).updateIfProvisional(family, edited.id(), "grama", null);

        assertThrows(FamilyOperationException.class, () -> service.complete(user, product.id(), "pacote", null));
        assertThrows(FamilyOperationException.class, () -> service.complete(user, product.id(), null, "Food"));
        when(products.findForUpdate(family, product.id())).thenReturn(Optional.empty());
        assertThrows(CatalogException.class, () -> service.complete(user, product.id(), null, null));
    }

    @Test
    void updateTurnsOffProvisional() {
        var product = provisional("Tomate", "other");
        when(products.findForUpdate(family, product.id())).thenReturn(Optional.of(product));
        assertEquals(false, service.update(user, product.id(), "Tomate", "produce", "quilograma").provisional());
    }
}
