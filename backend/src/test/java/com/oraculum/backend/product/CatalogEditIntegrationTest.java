package com.oraculum.backend.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** Feature 019: edição de produto e mercado (US1, US3). */
class CatalogEditIntegrationTest extends CatalogIntegrationSupport {
    @Test
    void editedProductAndStoreAppearInEveryRead() throws Exception {
        String milk = product(user, "Milk", "other", "litro");
        String market = store(user, "Marked");
        purchase(market, milk);
        listItem(milk);
        pantry(milk);

        putProduct(user, milk, "{\"name\":\"  Whole milk \",\"category\":\"dairy_eggs_deli\",\"unit\":\"litro\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(milk))
                .andExpect(jsonPath("$.name").value("Whole milk"))
                .andExpect(jsonPath("$.category").value("dairy_eggs_deli"))
                .andExpect(jsonPath("$.unit").value("litro"));
        putStore(user, market, "{\"name\":\" Market \"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(market))
                .andExpect(jsonPath("$.name").value("Market"));

        mockMvc.perform(as(user, get("/families/me/products")))
                .andExpect(jsonPath("$[0].name").value("Whole milk")).andExpect(jsonPath("$[0].category").value("dairy_eggs_deli"));
        mockMvc.perform(as(user, get("/families/me/stores"))).andExpect(jsonPath("$[0].name").value("Market"));
        mockMvc.perform(as(user, get("/families/me/shopping-list")))
                .andExpect(jsonPath("$[0].name").value("Whole milk")).andExpect(jsonPath("$[0].category").value("dairy_eggs_deli"));
        mockMvc.perform(as(user, get("/families/me/pantry")))
                .andExpect(jsonPath("$[0].name").value("Whole milk")).andExpect(jsonPath("$[0].category").value("dairy_eggs_deli"));
        mockMvc.perform(as(user, get("/families/me/purchases")))
                .andExpect(jsonPath("$[0].store.name").value("Market"))
                .andExpect(jsonPath("$[0].items[0].product.name").value("Whole milk"))
                .andExpect(jsonPath("$[0].items[0].product.category").value("dairy_eggs_deli"));
    }

    @Test
    void rejectsInvalidValuesWithoutChangingAndAllowsRepeatedNames() throws Exception {
        String milk = product(user, "Milk", "other", "litro");
        product(user, "Rice", "pantry_staples", "quilograma");
        for (String content : List.of(
                "{\"name\":\"M\",\"category\":\"other\",\"unit\":\"litro\"}",
                "{\"name\":\"Milk\",\"category\":\"Food\",\"unit\":\"litro\"}",
                "{\"name\":\"Milk\",\"category\":\"Other\",\"unit\":\"litro\"}",
                "{\"name\":\"Milk\",\"category\":\"other\",\"unit\":\"pacote\"}")) {
            putProduct(user, milk, content).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        }
        assertEquals("Milk|other|litro", row(milk));
        putProduct(user, milk, "{\"name\":\"Rice\",\"category\":\"pantry_staples\",\"unit\":\"quilograma\"}").andExpect(status().isOk());

        String first = store(user, "First market");
        store(user, "Second market");
        putStore(user, first, "{\"name\":\"S\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        assertEquals("First market", jdbc.queryForObject("SELECT name FROM store WHERE id = ?::uuid", String.class, first));
        putStore(user, first, "{\"name\":\"Second market\"}").andExpect(status().isOk());
    }

    @Test
    void unitChangesOnlyWithoutPantryEntries() throws Exception {
        String market = store(user, "Market");
        String rice = product(user, "Rice", "pantry_staples", "unidade");
        purchase(market, rice);
        listItem(rice);
        putProduct(user, rice, "{\"name\":\"Rice\",\"category\":\"pantry_staples\",\"unit\":\"quilograma\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.unit").value("quilograma"));
        assertEquals("unidade", jdbc.queryForObject("SELECT unit FROM purchase_item WHERE product_id = ?::uuid", String.class, rice));
        mockMvc.perform(as(user, get("/families/me/purchases"))).andExpect(jsonPath("$[0].items[0].product.unit").value("unidade"));

        String milk = product(user, "Milk", "dairy_eggs_deli", "litro");
        pantry(milk);
        putProduct(user, milk, "{\"name\":\"Milk\",\"category\":\"dairy_eggs_deli\",\"unit\":\"mililitro\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("UNIT_IN_USE"))
                .andExpect(jsonPath("$.error").isString());
        assertEquals("Milk|dairy_eggs_deli|litro", row(milk));
        putProduct(user, milk, "{\"name\":\"Whole milk\",\"category\":\"dairy_eggs_deli\",\"unit\":\"litro\"}")
                .andExpect(status().isOk());
    }

    @Test
    void missingForeignAndMalformedIdsGetTheSameNotFound() throws Exception {
        String foreignProduct = product(otherUser, "Secret", "other", "litro");
        String foreignStore = store(otherUser, "Secret market");
        String productBody = "{\"name\":\"Mine\",\"category\":\"other\",\"unit\":\"litro\"}";
        String expected = null;
        for (String id : List.of(foreignProduct, UUID.randomUUID().toString(), "not-a-uuid")) {
            String body = putProduct(user, id, productBody).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND")).andReturn().getResponse().getContentAsString();
            if (expected == null) expected = body;
            assertEquals(expected, body);
        }
        expected = null;
        for (String id : List.of(foreignStore, UUID.randomUUID().toString(), "not-a-uuid")) {
            String body = putStore(user, id, "{\"name\":\"Mine\"}").andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND")).andReturn().getResponse().getContentAsString();
            if (expected == null) expected = body;
            assertEquals(expected, body);
        }
        assertEquals("Secret|other|litro", row(foreignProduct));
        assertEquals("Secret market", jdbc.queryForObject("SELECT name FROM store WHERE id = ?::uuid", String.class, foreignStore));
    }

    @Test
    void requiresSessionAndAnExactBody() throws Exception {
        String milk = product(user, "Milk", "other", "litro");
        String market = store(user, "Market");
        mockMvc.perform(put("/families/me/products/" + milk).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Mine\",\"category\":\"other\",\"unit\":\"litro\"}")).andExpect(status().isForbidden());
        mockMvc.perform(put("/families/me/stores/" + market).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Mine\"}")).andExpect(status().isForbidden());
        for (String content : List.of("{}", "[]", "null", "{\"name\":\"Mine\",\"category\":\"other\"}",
                "{\"name\":\"Mine\",\"category\":\"other\",\"unit\":\"litro\",\"familyId\":\"" + otherFamily + "\"}",
                "{\"name\":7,\"category\":\"other\",\"unit\":\"litro\"}", "{\"name\":")) {
            putProduct(user, milk, content).andExpect(status().isBadRequest());
        }
        mockMvc.perform(as(user, put("/families/me/products/" + milk)).param("x", "1").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Mine\",\"category\":\"other\",\"unit\":\"litro\"}")).andExpect(status().isBadRequest());
        for (String content : List.of("{}", "[]", "{\"name\":\"Mine\",\"x\":1}", "{\"name\":1}")) {
            putStore(user, market, content).andExpect(status().isBadRequest());
        }
        assertEquals("Milk|other|litro", row(milk));
    }
}
