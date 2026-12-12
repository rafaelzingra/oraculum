package com.oraculum.backend.product;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {
    private static final Set<String> UNITS = Set.of("unidade", "grama", "quilograma", "mililitro", "litro");
    /** Feature 019, Grill Q1: códigos da lista padronizada; o rótulo fica no frontend. */
    static final Set<String> CATEGORIES = Set.of("produce", "meat_seafood", "dairy_eggs_deli", "bakery",
            "pantry_staples", "beverages", "frozen", "snacks_sweets", "cleaning", "personal_care", "baby", "pet",
            "other");
    private static final String OUTER_SPACES =
            "^[\\u0009-\\u000D\\u0020\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000\\uFEFF]+"
                    + "|[\\u0009-\\u000D\\u0020\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000\\uFEFF]+$";
    static final String NOT_FOUND = "Produto não encontrado.";
    private final ProductRepository products;
    private final FamilyRepository families;

    public ProductService(ProductRepository products, FamilyRepository families) {
        this.products = products;
        this.families = families;
    }

    @Transactional
    public Product create(UUID userId, String name, String category, String unit) {
        Family family = requireFamily(userId);
        String normalizedName = validated(name, category, unit);
        return products.create(family.id(), normalizedName, category, unit);
    }

    /** Edição com as regras da criação; a unidade não muda enquanto houver despensa (Grill Q4). */
    @Transactional
    public Product update(UUID userId, UUID productId, String name, String category, String unit) {
        Family family = requireFamily(userId);
        String normalizedName = validated(name, category, unit);
        Product current = products.findForUpdate(family.id(), productId)
                .orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
        if (!current.unit().equals(unit) && products.hasPantryEntries(family.id(), productId)) {
            throw new CatalogException(HttpStatus.CONFLICT, "UNIT_IN_USE",
                    "A unidade não pode mudar enquanto o produto tem entradas na despensa.", null);
        }
        products.update(family.id(), productId, normalizedName, category, unit);
        return new Product(productId, family.id(), normalizedName, category, unit);
    }

    /**
     * Exclusão sem transação (Solutions, Transações): a FK recusa o DELETE de forma atômica. A recontagem depois
     * da violação roda num comando novo, fora de qualquer transação abortada (revisão da 019).
     */
    public void delete(UUID userId, UUID productId) {
        Family family = requireFamily(userId);
        if (!products.exists(family.id(), productId)) throw CatalogException.notFound(NOT_FOUND);
        Map<String, Object> usage = products.usage(family.id(), productId);
        if (!usage.isEmpty()) throw inUse(usage);
        try {
            if (!products.delete(family.id(), productId)) throw CatalogException.notFound(NOT_FOUND);
        } catch (DataIntegrityViolationException exception) {
            throw inUse(products.usage(family.id(), productId));
        }
    }

    private static CatalogException inUse(Map<String, Object> usage) {
        return new CatalogException(HttpStatus.CONFLICT, "IN_USE", "O produto está em uso e não pode ser excluído.", usage);
    }

    private String validated(String name, String category, String unit) {
        String normalizedName = normalize(name);
        if (!validLength(normalizedName)) {
            throw new FamilyOperationException("Nome deve conter de 2 a 50 caracteres.", false);
        }
        if (category == null || !CATEGORIES.contains(category)) {
            throw new FamilyOperationException("Categoria inválida.", false);
        }
        if (unit == null || !UNITS.contains(unit)) {
            throw new FamilyOperationException("Unidade inválida.", false);
        }
        return normalizedName;
    }

    public List<Product> list(UUID userId) {
        return products.findByFamilyId(requireFamily(userId).id());
    }

    private Family requireFamily(UUID userId) {
        return families.findByUserId(userId)
                .orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true));
    }

    private String normalize(String value) {
        return value == null ? "" : value.replaceAll(OUTER_SPACES, "");
    }

    private boolean validLength(String value) {
        int length = value.codePointCount(0, value.length());
        return length >= 2 && length <= 50;
    }
}
