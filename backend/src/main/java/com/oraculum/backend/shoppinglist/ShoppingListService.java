package com.oraculum.backend.shoppinglist;

import java.util.List;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.springframework.stereotype.Service;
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

    @Transactional
    public AddResult add(UUID userId, UUID productId) {
        UUID familyId = requireFamily(userId).id();
        if (!items.productBelongsToFamily(familyId, productId)) {
            throw new FamilyOperationException("Produto não encontrado.", true);
        }
        boolean created = items.insertIfMissing(UUID.randomUUID(), familyId, productId);
        ShoppingListItem item = items.findByFamilyAndProduct(familyId, productId)
                .orElseThrow(() -> new IllegalStateException("Shopping list item was not persisted."));
        return new AddResult(item, created);
    }

    @Transactional
    public ShoppingListItem updateStatus(UUID userId, UUID itemId, ShoppingListStatus status) {
        UUID familyId = requireFamily(userId).id();
        if (!items.updateStatus(familyId, itemId, status)) {
            throw new FamilyOperationException("Item da lista não encontrado.", true);
        }
        return items.findByFamilyAndId(familyId, itemId)
                .orElseThrow(() -> new IllegalStateException("Updated shopping list item was not found."));
    }

    @Transactional
    public ShoppingListItem updateFixed(UUID userId, UUID itemId, boolean fixed) {
        UUID familyId = requireFamily(userId).id();
        if (!items.updateFixed(familyId, itemId, fixed)) {
            throw new FamilyOperationException("Item da lista não encontrado.", true);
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
            throw new FamilyOperationException("Item da lista não encontrado.", true);
        }
    }

    private Family requireFamily(UUID userId) {
        return families.findByUserId(userId)
                .orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true));
    }

    public record AddResult(ShoppingListItem item, boolean created) {
    }
}
