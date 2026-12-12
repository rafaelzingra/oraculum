package com.oraculum.backend.store;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.product.CatalogException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StoreService {
    private static final Pattern OUTER_SPACES = Pattern.compile(
            "^[\\u0009-\\u000D\\u0020\\u0085\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000\\uFEFF]+"
                    + "|[\\u0009-\\u000D\\u0020\\u0085\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000\\uFEFF]+$");
    static final String NOT_FOUND = "Estabelecimento não encontrado.";
    private final StoreRepository stores;
    private final FamilyRepository families;

    public StoreService(StoreRepository stores, FamilyRepository families) {
        this.stores = stores;
        this.families = families;
    }

    @Transactional
    public Store create(UUID userId, String name) {
        Family family = requireFamily(userId);
        return stores.create(family.id(), validated(name));
    }

    /** Edição com as regras da criação (013); vale a última gravação (Spec, Edge Cases). */
    @Transactional
    public Store update(UUID userId, UUID storeId, String name) {
        Family family = requireFamily(userId);
        String normalized = validated(name);
        if (!stores.update(family.id(), storeId, normalized)) throw CatalogException.notFound(NOT_FOUND);
        return new Store(storeId, family.id(), normalized);
    }

    /** Exclusão sem transação, como a do produto: a FK recusa o DELETE de forma atômica (Solutions, Transações). */
    public void delete(UUID userId, UUID storeId) {
        Family family = requireFamily(userId);
        if (!stores.exists(family.id(), storeId)) throw CatalogException.notFound(NOT_FOUND);
        int purchases = stores.purchases(family.id(), storeId);
        if (purchases > 0) throw inUse(purchases);
        try {
            if (!stores.delete(family.id(), storeId)) throw CatalogException.notFound(NOT_FOUND);
        } catch (DataIntegrityViolationException exception) {
            throw inUse(stores.purchases(family.id(), storeId));
        }
    }

    private static CatalogException inUse(int purchases) {
        return new CatalogException(HttpStatus.CONFLICT, "IN_USE", "O estabelecimento está em uso e não pode ser excluído.",
                Map.of("purchases", purchases));
    }

    private String validated(String name) {
        String normalized = name == null ? "" : OUTER_SPACES.matcher(name).replaceAll("");
        int length = normalized.codePointCount(0, normalized.length());
        if (length < 2 || length > 50) {
            throw new FamilyOperationException("Nome deve conter de 2 a 50 caracteres.", false);
        }
        return normalized;
    }

    public List<Store> list(UUID userId) {
        return stores.findByFamilyId(requireFamily(userId).id());
    }

    private Family requireFamily(UUID userId) {
        return families.findByUserId(userId)
                .orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true));
    }
}
