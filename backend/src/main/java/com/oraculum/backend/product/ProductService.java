package com.oraculum.backend.product;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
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
    private final ProductRepository products;
    private final FamilyRepository families;

    public ProductService(ProductRepository products, FamilyRepository families) {
        this.products = products;
        this.families = families;
    }

    @Transactional
    public Product create(UUID userId, String name, String category, String unit) {
        Family family = requireFamily(userId);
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
        return products.create(family.id(), normalizedName, category, unit);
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
