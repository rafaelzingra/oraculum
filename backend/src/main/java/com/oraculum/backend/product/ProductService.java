package com.oraculum.backend.product;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.receipt.DescriptionNormalizer;
import com.oraculum.backend.receipt.NameKey;
import com.oraculum.backend.receipt.ReceiptDescription;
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
    static final String NOT_FOUND = "product.not_found";
    private final ProductRepository products;
    private final FamilyRepository families;
    private final DescriptionNormalizer normalizer;

    public ProductService(ProductRepository products, FamilyRepository families,
                          DescriptionNormalizer normalizer) {
        this.normalizer = normalizer;
        this.products = products;
        this.families = families;
    }

    @Transactional
    public Product create(UUID userId, String name, String category, String unit) {
        Family family = requireFamily(userId);
        String normalizedName = validated(name, category, unit);
        return products.create(family.id(), normalizedName, category, unit);
    }

    /** Resultado de {@link #quick}: {@code created} indica 201; falso é reaproveitamento (200). */
    public record QuickResult(Product product, boolean created) {}

    /** Feature 088: cria produto provisório pelo nome ou reaproveita o de mesma chave de nome. */
    @Transactional
    public QuickResult quick(UUID userId, String name, String category) {
        Family family = requireFamily(userId);
        String normalizedName = normalize(name);
        if (!validLength(normalizedName)) throw new FamilyOperationException("name.invalid_length", false);
        String chosen = category == null ? "other" : category;
        if (!CATEGORIES.contains(chosen)) throw new FamilyOperationException("product.invalid_category", false);
        families.lockFamily(family.id());
        String key = NameKey.of(normalizedName);
        for (Product existing : products.findByFamilyId(family.id())) {
            if (NameKey.of(existing.name()).equals(key)) return new QuickResult(existing, false);
        }
        return new QuickResult(products.createProvisional(family.id(), normalizedName, chosen), true);
    }

    /** Uma consulta de IA por produto provisório em "other"; falhas e respostas inúteis não mudam nada. */
    public Product suggestCategory(UUID userId, UUID productId) {
        Family family = requireFamily(userId);
        Product product = products.find(family.id(), productId)
                .orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
        if (!product.provisional() || !"other".equals(product.category())) return product;
        if (!products.claimAiTry(family.id(), productId)) return product;
        try {
            var suggestion = normalizer.normalize(List.of(ReceiptDescription.normalize(product.name())), List.of())
                    .values().stream().findFirst().orElse(null);
            String category = suggestion == null ? null : suggestion.category();
            if (category != null && CATEGORIES.contains(category) && !"other".equals(category)) {
                products.updateCategoryIfProvisional(family.id(), productId, category);
            }
        } catch (RuntimeException ignored) {
            // falha da IA: o produto segue como está
        }
        return products.find(family.id(), productId).orElse(product);
    }

    @Transactional
    public Product complete(UUID userId, UUID productId, String unit, String category) {
        Family family = requireFamily(userId);
        if (unit != null && !UNITS.contains(unit)) throw new FamilyOperationException("product.invalid_unit", false);
        if (category != null && !CATEGORIES.contains(category)) {
            throw new FamilyOperationException("product.invalid_category", false);
        }
        Product product = products.findForUpdate(family.id(), productId)
                .orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
        if (!product.provisional()) return product;
        products.updateIfProvisional(family.id(), productId, unit, category);
        return new Product(productId, family.id(), product.name(), category == null ? product.category() : category,
                unit == null ? product.unit() : unit, false);
    }

    /** Edição com as regras da criação. */
    @Transactional
    public Product update(UUID userId, UUID productId, String name, String category, String unit) {
        Family family = requireFamily(userId);
        String normalizedName = validated(name, category, unit);
        products.findForUpdate(family.id(), productId).orElseThrow(() -> CatalogException.notFound(NOT_FOUND));
        products.update(family.id(), productId, normalizedName, category, unit);
        return new Product(productId, family.id(), normalizedName, category, unit, false);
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
        return new CatalogException(HttpStatus.CONFLICT, "IN_USE", "product.in_use", usage);
    }

    private String validated(String name, String category, String unit) {
        String normalizedName = normalize(name);
        if (!validLength(normalizedName)) {
            throw new FamilyOperationException("name.invalid_length", false);
        }
        if (category == null || !CATEGORIES.contains(category)) {
            throw new FamilyOperationException("product.invalid_category", false);
        }
        if (unit == null || !UNITS.contains(unit)) {
            throw new FamilyOperationException("product.invalid_unit", false);
        }
        return normalizedName;
    }

    public List<Product> list(UUID userId) {
        return products.findByFamilyId(requireFamily(userId).id());
    }

    private Family requireFamily(UUID userId) {
        return families.findByUserId(userId)
                .orElseThrow(() -> new FamilyOperationException("family.not_found", true));
    }

    private String normalize(String value) {
        return value == null ? "" : value.replaceAll(OUTER_SPACES, "");
    }

    private boolean validLength(String value) {
        int length = value.codePointCount(0, value.length());
        return length >= 2 && length <= 50;
    }
}
