package com.oraculum.backend.productphoto;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/** Feature 041: hosts aceitos dos quatro projetos Open Facts, sem misturar foto e página. */
@Tag("unit")
class PhotoUrlsTest {
    @Test
    void acceptsImageAndSiteHostsOfEachProject() {
        for (PhotoSearchClient.Source source : PhotoSearchClient.Source.values()) {
            assertTrue(PhotoUrls.image("https://images." + source.domain() + "/images/products/1/front.200.jpg"), source.name());
            assertTrue(PhotoUrls.image("https://static." + source.domain() + "/images/products/1/front.200.jpg"), source.name());
            assertTrue(PhotoUrls.site("https://world." + source.domain() + "/product/1"), source.name());
        }
    }

    @Test
    void rejectsMixedKindsAndForgedHosts() {
        assertFalse(PhotoUrls.image("https://world.openbeautyfacts.org/product/1"));
        assertFalse(PhotoUrls.site("https://images.openpetfoodfacts.org/images/products/1/front.200.jpg"));
        assertFalse(PhotoUrls.site("https://static.openproductsfacts.org/product/1"));
        assertFalse(PhotoUrls.image("https://images.openbeautyfacts.org.evil.example/front.jpg"));
        assertFalse(PhotoUrls.image("https://evil.example/images.openbeautyfacts.org/front.jpg"));
        assertFalse(PhotoUrls.image("https://user@images.openbeautyfacts.org/front.jpg"));
        assertFalse(PhotoUrls.image("http://images.openbeautyfacts.org/front.jpg"));
        assertFalse(PhotoUrls.image("https://images.openbeautyfacts.org:8443/front.jpg"));
        assertFalse(PhotoUrls.site("https://world.example.org/product/1"));
    }
}
