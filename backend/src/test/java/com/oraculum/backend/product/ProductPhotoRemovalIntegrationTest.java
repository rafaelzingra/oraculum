package com.oraculum.backend.product;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

/** Feature 050: sem campos de foto nas respostas e sem as rotas de foto (o denyAll responde 403). */
class ProductPhotoRemovalIntegrationTest extends CatalogIntegrationSupport {
    private static final String[] PHOTO_FIELDS = {"photoUrl", "photoPending", "photographer", "photographerUrl"};

    private void noPhotoFields(ResultActions result, String prefix) throws Exception {
        for (String field : PHOTO_FIELDS) {
            result.andExpect(jsonPath(prefix + "." + field).doesNotExist());
        }
    }

    @Test
    void productPantryAndListResponsesHaveNoPhotoFields() throws Exception {
        String body = "{\"name\":\"Milk\",\"category\":\"dairy_eggs_deli\",\"unit\":\"litro\"}";
        noPhotoFields(mockMvc.perform(as(user, post("/families/me/products")).contentType(MediaType.APPLICATION_JSON)
                .content(body)).andExpect(status().isCreated()), "$");
        String milk = product(user, "Rice", "pantry_staples", "unidade");
        String market = store(user, "Market");
        purchase(market, milk);
        listItem(milk);

        noPhotoFields(putProduct(user, milk, body).andExpect(status().isOk()), "$");
        noPhotoFields(mockMvc.perform(as(user, get("/families/me/products"))).andExpect(status().isOk()), "$[0]");
        noPhotoFields(mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(status().isOk()), "$[0]");
        noPhotoFields(mockMvc.perform(as(user, get("/families/me/shopping-list"))).andExpect(status().isOk()), "$[0]");
    }

    @Test
    void removedPhotoRoutesAreDenied() throws Exception {
        String id = product(user, "Milk", "other", "litro");
        String base = "/families/me/products/" + id;
        mockMvc.perform(as(user, post("/families/me/product-photos/sync"))).andExpect(status().isForbidden());
        mockMvc.perform(as(user, get(base + "/photo-options"))).andExpect(status().isForbidden());
        mockMvc.perform(as(user, put(base + "/photo")).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(as(user, get(base + "/photo/image"))).andExpect(status().isForbidden());
        mockMvc.perform(as(user, delete(base + "/photo"))).andExpect(status().isForbidden());
    }
}
