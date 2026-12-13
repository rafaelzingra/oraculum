package com.oraculum.backend.purchase;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.product.ProductService;
import com.oraculum.backend.receipt.ReceiptMappingRepository;
import com.oraculum.backend.shoppinglist.ShoppingListRepository;
import com.oraculum.backend.store.StoreService;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class PurchaseServiceTest {
    @Test
    void preservesRepeatedItemsWithTheirValues() {
        var families = mock(FamilyRepository.class);
        var purchases = mock(PurchaseRepository.class);
        var service = new PurchaseService(families, purchases, mock(ProductService.class),
                mock(StoreService.class), mock(ReceiptMappingRepository.class), mock(ShoppingListRepository.class));
        UUID user = UUID.randomUUID();
        UUID family = UUID.randomUUID();
        UUID store = UUID.randomUUID();
        UUID product = UUID.randomUUID();
        when(families.findByUserId(user)).thenReturn(Optional.of(new Family(family, "Family", OffsetDateTime.now())));
        when(purchases.findStore(family, store)).thenReturn(Optional.of("Store"));
        when(purchases.findProduct(family, product))
                .thenReturn(Optional.of(new PurchaseRepository.Product(product, "Milk", "dairy_eggs_deli", "litro")));
        var result = service.create(user, new PurchaseService.CreateRequest("2026-01-01", store, List.of(
                new PurchaseService.ItemRequest(product, "1.5", "0"),
                new PurchaseService.ItemRequest(product, "2", "3.40"))));
        assertEquals(2, result.items().size());
        assertEquals("1.500", result.items().get(0).quantity());
        assertEquals("3.40", result.items().get(1).unitPrice());
        verify(purchases, times(2)).insertItem(any());
    }

    @Test
    void resolvesReferencesOnlyInCurrentFamilyAndRejectsMissingOnes() {
        var families = mock(FamilyRepository.class);
        var purchases = mock(PurchaseRepository.class);
        var service = new PurchaseService(families, purchases, mock(ProductService.class),
                mock(StoreService.class), mock(ReceiptMappingRepository.class), mock(ShoppingListRepository.class));
        UUID user = UUID.randomUUID();
        UUID family = UUID.randomUUID();
        UUID store = UUID.randomUUID();
        UUID product = UUID.randomUUID();
        var request = new PurchaseService.CreateRequest("2026-01-01", store,
                List.of(new PurchaseService.ItemRequest(product, "1", "0")));
        assertThrows(FamilyOperationException.class, () -> service.create(user, request));
        when(families.findByUserId(user)).thenReturn(Optional.of(new Family(family, "Family", OffsetDateTime.now())));
        assertThrows(FamilyOperationException.class, () -> service.create(user, request));
        when(purchases.findStore(family, store)).thenReturn(Optional.of("Store"));
        assertThrows(FamilyOperationException.class, () -> service.create(user, request));
        verify(purchases).findProduct(family, product);
        verify(purchases, never()).insertPurchase(any(), any(), any(), any());
    }

    @Test
    void derivesCountAndTotalRoundingEachItemHalfUp() {
        var milk = new PurchaseDtos.ProductResponse(UUID.randomUUID().toString(), "Milk", "dairy_eggs_deli", "litro");
        var store = new PurchaseDtos.StoreResponse(UUID.randomUUID().toString(), "Market");
        var repeated = new PurchaseDtos.PurchaseResponse("id", "2026-01-01", store, List.of(
                new PurchaseDtos.ItemResponse(milk, "0.333", "1.01"),
                new PurchaseDtos.ItemResponse(milk, "0.333", "1.01"),
                new PurchaseDtos.ItemResponse(milk, "1.500", "0.00")));
        assertEquals(3, repeated.itemCount());
        assertEquals("0.68", repeated.total());
        var rounding = new PurchaseDtos.PurchaseResponse("id", "2026-01-01", store, List.of(
                new PurchaseDtos.ItemResponse(milk, "0.500", "0.01"),
                new PurchaseDtos.ItemResponse(milk, "2", "3.40")));
        assertEquals("6.81", rounding.total());
        var limit = new PurchaseDtos.PurchaseResponse("id", "2026-01-01", store,
                List.of(new PurchaseDtos.ItemResponse(milk, "999999.999", "999999.99")));
        assertEquals("999999989000.00", limit.total());
    }

    @Test
    void acceptsExactDecimalLimitsAndRejectsInvalidInput() {
        assertEquals(new BigDecimal("999999.999"), PurchaseService.quantity("999999.999"));
        assertEquals(new BigDecimal("0.001"), PurchaseService.quantity("0.001"));
        assertEquals(new BigDecimal("999999.99"), PurchaseService.unitPrice("999999.99"));
        assertEquals(new BigDecimal("0.00"), PurchaseService.unitPrice("0.00"));
        for (String value : new String[] {"0", "-1", "1.0000", "1000000", "1e2", ".1", "1.", "1,5", " 1", ""}) {
            assertThrows(FamilyOperationException.class, () -> PurchaseService.quantity(value), value);
        }
        for (String value : new String[] {"-1", "1.000", "1000000", "1e2", ".1", "1.", "1,5", ""}) {
            assertThrows(FamilyOperationException.class, () -> PurchaseService.unitPrice(value), value);
        }
    }

    @Test
    void validatesCalendarDatesStrictly() {
        assertEquals(LocalDate.of(1, 1, 1), PurchaseService.date("0001-01-01"));
        assertEquals(LocalDate.of(9999, 12, 31), PurchaseService.date("9999-12-31"));
        for (String value : new String[] {"0000-01-01", "10000-01-01", "2025-02-29", "2026-2-01", "", "2026-01-01T00:00:00"}) {
            assertThrows(FamilyOperationException.class, () -> PurchaseService.date(value), value);
        }
    }
}
