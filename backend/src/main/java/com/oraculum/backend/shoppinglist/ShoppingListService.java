package com.oraculum.backend.shoppinglist;

import java.util.List;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ShoppingListService {
    private final ShoppingListRepository items;
    private final FamilyRepository families;

    public ShoppingListService(ShoppingListRepository items, FamilyRepository families) {
        this.items = items;
        this.families = families;
    }

    @Transactional(readOnly = true)
    public List<ShoppingListItem> list(UUID userId) {
        return items.findByFamilyId(requireFamily(userId).id());
    }

    /** Lista e ciclo lidos no mesmo instante (REPEATABLE READ), para o cabeçalho corresponder à lista. */
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public ListResult listWithCycle(UUID userId) {
        UUID familyId = requireFamily(userId).id();
        List<ShoppingListItem> found = items.findByFamilyId(familyId);
        return new ListResult(found, items.cycleMillis(familyId));
    }

    @Transactional
    public AddResult add(UUID userId, UUID productId) {
        UUID familyId = requireFamily(userId).id();
        if (!items.productBelongsToFamily(familyId, productId)) {
            throw new FamilyOperationException("product.not_found", true);
        }
        boolean created = items.insertIfMissing(UUID.randomUUID(), familyId, productId, userId);
        ShoppingListItem item = items.findByFamilyAndProduct(familyId, productId)
                .orElseThrow(() -> new IllegalStateException("Shopping list item was not persisted."));
        return new AddResult(item, created);
    }

    public ShoppingListItem updateStatus(UUID userId, UUID itemId, ShoppingListStatus status) {
        return updateStatus(userId, itemId, status, null);
    }

    /** Com {@code expectedCycle}, só altera se o ciclo da família ainda for esse; senão 409. */
    @Transactional
    public ShoppingListItem updateStatus(UUID userId, UUID itemId, ShoppingListStatus status, Long expectedCycle) {
        UUID familyId = requireFamily(userId).id();
        if (expectedCycle != null) {
            items.lockFamily(familyId);
            if (items.cycleMillis(familyId) != expectedCycle) {
                throw new FamilyOperationException("shopping.stale_cycle", true);
            }
        }
        if (!items.updateStatus(familyId, itemId, status)) {
            throw new FamilyOperationException("shopping.item_not_found", true);
        }
        return items.findByFamilyAndId(familyId, itemId)
                .orElseThrow(() -> new IllegalStateException("Updated shopping list item was not found."));
    }

    @Transactional
    public ShoppingListItem updateFixed(UUID userId, UUID itemId, boolean fixed) {
        UUID familyId = requireFamily(userId).id();
        if (!items.updateFixed(familyId, itemId, fixed)) {
            throw new FamilyOperationException("shopping.item_not_found", true);
        }
        return items.findByFamilyAndId(familyId, itemId)
                .orElseThrow(() -> new IllegalStateException("Updated shopping list item was not found."));
    }

    @Transactional
    public List<ShoppingListItem> finish(UUID userId) {
        UUID familyId = requireFamily(userId).id();
        items.finishCycle(familyId);
        return items.findByFamilyId(familyId);
    }

    @Transactional
    public void remove(UUID userId, UUID itemId) {
        UUID familyId = requireFamily(userId).id();
        if (!items.delete(familyId, itemId)) {
            throw new FamilyOperationException("shopping.item_not_found", true);
        }
    }

    private Family requireFamily(UUID userId) {
        return families.findByUserId(userId)
                .orElseThrow(() -> new FamilyOperationException("family.not_found", true));
    }

    public record ListResult(List<ShoppingListItem> items, long cycle) {
    }

    public record AddResult(ShoppingListItem item, boolean created) {
    }
}
