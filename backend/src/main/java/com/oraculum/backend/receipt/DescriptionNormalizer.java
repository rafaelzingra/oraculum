package com.oraculum.backend.receipt;

import java.util.List;
import java.util.Map;

import com.oraculum.backend.product.Product;

/** Sugere nome genérico e categoria para descrições de cupom (Feature 037). Nunca lança: falha vira mapa vazio. */
public interface DescriptionNormalizer {
    /** {@code category} é nula quando a IA não indicou uma categoria válida. */
    record Normalized(String name, String category) {}

    /** Chave do mapa: descrição normalizada por {@link ReceiptDescription#normalize}. */
    Map<String, Normalized> normalize(List<String> descriptions, List<Product> familyProducts);
}
