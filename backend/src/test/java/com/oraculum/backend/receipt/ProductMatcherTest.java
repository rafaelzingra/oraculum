package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.product.Product;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class ProductMatcherTest {
    private static Product product(String name) {
        return new Product(UUID.randomUUID(), UUID.randomUUID(), name, "other", "unidade");
    }

    private static Optional<String> match(String description, String... names) {
        List<Product> products = Arrays.stream(names).map(ProductMatcherTest::product).toList();
        return ProductMatcher.match(description, products).map(Product::name);
    }

    @Test
    void linksWhenAllNameWordsAppearAndBrandAndSizeAreIgnored() {
        assertEquals(Optional.of("Leite integral"), match("LEITE INTEG PIRAC 1L", "Leite integral", "Arroz"));
        assertEquals(Optional.of("Arroz"), match("ARROZ TIO JOAO 5KG", "Arroz", "Leite integral"));
    }

    @Test
    void doesNotLinkWithTwoCandidates() {
        assertTrue(match("ARROZ INTEGRAL TIO JOAO 5KG", "Arroz", "Arroz integral").isEmpty());
        assertTrue(match("LEITE INTEGRAL DESNATADO 1L", "Leite integral", "Leite desnatado").isEmpty());
    }

    @Test
    void doesNotLinkWhenAWordIsMissing() {
        assertTrue(match("ARROZ TIO JOAO 5KG", "Arroz integral").isEmpty());
    }

    @Test
    void acceptsPluralAndAbbreviationByPrefix() {
        assertEquals(Optional.of("Banana"), match("BANANAS PRATA KG", "Banana"));
        assertEquals(Optional.of("Biscoito recheado"), match("BISC RECHEADO 140G", "Biscoito recheado"));
        assertTrue(match("BANANEIRA KG", "Banana").isEmpty());
    }

    @Test
    void ignoresAccentsAndCase() {
        assertEquals(Optional.of("Feijão"), match("FEIJAO CARIOCA 1KG", "Feijão"));
    }

    @Test
    void excludedDescriptionsNeverLinkToGenericGroupProducts() {
        assertTrue(match("CALDO DE FRANGO KNORR", "Frango").isEmpty());
        assertTrue(match("RACAO CARNE CAES", "Carne").isEmpty());
        assertEquals(Optional.of("Frango"), match("PEITO FRANGO KG", "Frango"));
        assertEquals(Optional.of("Caldo de frango"), match("CALDO DE FRANGO KNORR", "Caldo de frango", "Frango"));
    }

    @Test
    void neverLinksANameMadeOnlyOfShortOrNumericWords() {
        assertTrue(match("UM 12 A1 PASCOA 100G", "Um", "12", "A1").isEmpty());
    }
}
