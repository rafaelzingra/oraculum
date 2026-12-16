package com.oraculum.backend.productphoto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

/** Feature 041, T005: opções, escolha e remoção, com validação de URL, 401, 404 e 502. */
class ProductPhotoChoiceIntegrationTest extends ProductPhotoIntegrationSupport {
    private static final String IMAGE = "https://images.openfoodfacts.org/photo/5/p_150.jpg";
    private static final String PHOTOGRAPHER = "https://world.openfoodfacts.org/users/ann-1/";
    private static final String PAGE = "https://world.openfoodfacts.org/photos/5/";

    private static String body(String url, String photographer, String photographerUrl, String sourceUrl) {
        return "{\"url\":\"" + url + "\",\"photographer\":\"" + photographer + "\",\"photographerUrl\":\""
                + photographerUrl + "\",\"sourceUrl\":\"" + sourceUrl + "\"}";
    }

    private ResultActions choose(UUID who, UUID product, String content) throws Exception {
        return mockMvc.perform(as(who, put("/families/me/products/" + product + "/photo"))
                .contentType(MediaType.APPLICATION_JSON).content(content));
    }

    @Test
    void optionsReturnUpToEightLiveResultsByTheCurrentNameAndCountTheAttempt() throws Exception {
        UUID rice = product(user, "Rice");
        fake.handler = query -> FakePhotoSearchClient.photos(8);

        mockMvc.perform(as(user, get("/families/me/products/" + rice + "/photo-options")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8))
                .andExpect(jsonPath("$[0].sourceId").value("1"))
                .andExpect(jsonPath("$[0].url").value("https://images.openfoodfacts.org/photo/1/p_150.jpg"))
                .andExpect(jsonPath("$[0].photographer").value("Photographer 1"))
                .andExpect(jsonPath("$[0].photographerUrl").value("https://world.openfoodfacts.org/users/photographer-1/"))
                .andExpect(jsonPath("$[0].sourceUrl").value("https://world.openfoodfacts.org/photos/1/"));

        assertEquals(List.of("Rice"), fake.queries);
        assertEquals(1, attempts());
        assertEquals("PENDING", photoStatus(rice));
    }

    @Test
    void optionsAnswer502WhenOpenFoodFactsFailsAndStillCountTheAttempt() throws Exception {
        UUID rice = product(user, "Rice");
        fake.handler = query -> {
            throw new PhotoSearchClient.Unavailable("down");
        };

        mockMvc.perform(as(user, get("/families/me/products/" + rice + "/photo-options")))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.code").value("PHOTOS_UNAVAILABLE"));

        assertEquals(1, attempts());
    }

    @Test
    void choosingStoresThePhotoAsUserChoiceAndRenamingDoesNotChangeIt() throws Exception {
        UUID rice = product(user, "Rice");

        choose(user, rice, body(IMAGE, "Ann", PHOTOGRAPHER, PAGE)).andExpect(status().isOk())
                .andExpect(jsonPath("$.photoUrl").value(org.hamcrest.Matchers.startsWith(localPrefix(rice))))
                .andExpect(jsonPath("$.photographer").value("Ann"))
                .andExpect(jsonPath("$.photographerUrl").value(PHOTOGRAPHER));
        mockMvc.perform(as(user, put("/families/me/products/" + rice)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Brown rice\",\"category\":\"other\",\"unit\":\"unidade\"}"))
                .andExpect(status().isOk());

        assertEquals("FOUND", photoStatus(rice));
        assertEquals(true, jdbc.queryForObject("SELECT chosen_by_user FROM product_photo WHERE product_id = ?",
                Boolean.class, rice));
        assertTrue(photoUrl(rice).startsWith(localPrefix(rice)));
        assertEquals(List.of(IMAGE), fake.downloads);
    }

    @Test
    void storedImageIsServedOnlyToTheFamilyWithPrivateCache() throws Exception {
        UUID rice = product(user, "Rice");
        choose(user, rice, body(IMAGE, "Ann", PHOTOGRAPHER, PAGE)).andExpect(status().isOk());
        String url = photoUrl(rice);

        mockMvc.perform(as(user, get(url))).andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/jpeg"))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("private")))
                .andExpect(content().bytes(FakePhotoSearchClient.IMAGE_BYTES));
        mockMvc.perform(get(url)).andExpect(status().isUnauthorized());
        mockMvc.perform(as(otherUser, get(url))).andExpect(status().isNotFound());
        mockMvc.perform(as(user, get(url + "&x=1"))).andExpect(status().isBadRequest());

        mockMvc.perform(as(user, delete("/families/me/products/" + rice + "/photo"))).andExpect(status().isNoContent());
        mockMvc.perform(as(user, get(url))).andExpect(status().isNotFound());
    }

    @Test
    void choosingAnswers502WhenTheDownloadFailsAndKeepsThePreviousState() throws Exception {
        UUID rice = product(user, "Rice");
        fake.downloader = url -> {
            throw new PhotoSearchClient.Unavailable("down");
        };

        choose(user, rice, body(IMAGE, "Ann", PHOTOGRAPHER, PAGE)).andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.code").value("PHOTOS_UNAVAILABLE"));

        assertEquals("PENDING", photoStatus(rice));
    }

    @Test
    void choiceRejectsEveryUrlThatIsNotAnExactOpenFoodFactsHttpsUrl() throws Exception {
        UUID rice = product(user, "Rice");
        List<String> badImages = List.of("http://images.openfoodfacts.org/p.jpeg", "https://evil.example/p.jpeg",
                "https://images.openfoodfacts.org@evil.example/", "https://user:pw@images.openfoodfacts.org/p.jpeg",
                "https://images.openfoodfacts.org:8443/p.jpeg", "https://images.openfoodfacts.org.evil.example/p.jpeg",
                "https://world.openfoodfacts.org/p.jpeg", "not a url", "javascript:alert(1)", "//images.openfoodfacts.org/p.jpeg",
                "https://images.openfoodfacts.org/" + "a".repeat(600));
        for (String bad : badImages) {
            choose(user, rice, body(bad, "Ann", PHOTOGRAPHER, PAGE)).andExpect(status().isBadRequest());
        }
        choose(user, rice, body(IMAGE, "Ann", "https://images.openfoodfacts.org/@ann", PAGE)).andExpect(status().isBadRequest());
        choose(user, rice, body(IMAGE, "Ann", PHOTOGRAPHER, "http://world.openfoodfacts.org/photo/5/"))
                .andExpect(status().isBadRequest());
        choose(user, rice, body(IMAGE, "Ann", PHOTOGRAPHER, "https://world.openfoodfacts.org@evil.example/"))
                .andExpect(status().isBadRequest());
        choose(user, rice, body(IMAGE, " ", PHOTOGRAPHER, PAGE)).andExpect(status().isBadRequest());
        choose(user, rice, "{\"url\":\"" + IMAGE + "\"}").andExpect(status().isBadRequest());
        choose(user, rice, "{\"url\":1,\"photographer\":\"a\",\"photographerUrl\":\"b\",\"sourceUrl\":\"c\"}")
                .andExpect(status().isBadRequest());
        choose(user, rice, "").andExpect(status().isBadRequest());

        assertEquals("PENDING", photoStatus(rice));
        assertEquals(0, fake.downloads.size());
    }

    @Test
    void removingMarksRemovedIsIdempotentAndNeverComesBackBySync() throws Exception {
        UUID rice = product(user, "Rice");
        choose(user, rice, body(IMAGE, "Ann", PHOTOGRAPHER, PAGE)).andExpect(status().isOk());

        for (int i = 0; i < 2; i++) {
            mockMvc.perform(as(user, delete("/families/me/products/" + rice + "/photo")))
                    .andExpect(status().isNoContent());
        }
        service(150).sync(user);

        assertEquals("REMOVED", photoStatus(rice));
        assertEquals(0, fake.queries.size());
        mockMvc.perform(as(user, get("/families/me/products"))).andExpect(jsonPath("$[0].photoUrl").value((Object) null))
                .andExpect(jsonPath("$[0].photoPending").value(false));
    }

    @Test
    void routesNeedASessionAndHideProductsOfOtherFamilies() throws Exception {
        UUID rice = product(user, "Rice");
        String photo = "/families/me/products/" + rice + "/photo";
        String options = photo + "-options";

        mockMvc.perform(get(options)).andExpect(status().isUnauthorized());
        mockMvc.perform(put(photo).contentType(MediaType.APPLICATION_JSON).content(body(IMAGE, "A", PHOTOGRAPHER, PAGE)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete(photo)).andExpect(status().isUnauthorized());

        mockMvc.perform(as(otherUser, get(options))).andExpect(status().isNotFound());
        choose(otherUser, rice, body(IMAGE, "A", PHOTOGRAPHER, PAGE)).andExpect(status().isNotFound());
        mockMvc.perform(as(otherUser, delete(photo))).andExpect(status().isNotFound());
        mockMvc.perform(as(user, get("/families/me/products/not-a-uuid/photo-options")))
                .andExpect(status().isNotFound());
        mockMvc.perform(as(user, delete("/families/me/products/" + UUID.randomUUID() + "/photo")))
                .andExpect(status().isNotFound());

        assertEquals("PENDING", photoStatus(rice));
        assertEquals(0, fake.queries.size());
    }
}
