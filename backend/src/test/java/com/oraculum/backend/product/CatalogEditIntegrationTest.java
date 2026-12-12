package com.oraculum.backend.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Feature 019: edição de produto e mercado (US1, US3). */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class CatalogEditIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired MockMvc mockMvc;
    @Autowired JwtService jwtService;
    @Autowired ObjectMapper json;
    UUID user;
    UUID family;
    UUID otherUser;
    UUID otherFamily;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        otherUser = UUID.randomUUID();
        family = UUID.randomUUID();
        otherFamily = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?), (?, ?)", user, user + "@example.test",
                otherUser, otherUser + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", family, "First", otherFamily, "Second");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?), (?, ?)", user, family, otherUser, otherFamily);
    }

    @AfterEach
    void cleanUp() {
        for (UUID id : List.of(family, otherFamily)) {
            for (String table : List.of("purchase_item", "purchase", "pantry_entry", "shopping_list_item",
                    "receipt_description_mapping", "product", "store")) {
                jdbc.update("DELETE FROM " + table + " WHERE family_id = ?", id);
            }
        }
        jdbc.update("DELETE FROM user_family WHERE user_id IN (?, ?)", user, otherUser);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id IN (?, ?)", user, otherUser);
    }

    MockHttpServletRequestBuilder as(UUID who, MockHttpServletRequestBuilder request) {
        return request.cookie(new Cookie("jwt", jwtService.generateToken(who)));
    }

    JsonNode created(UUID who, String url, String content) throws Exception {
        String body = mockMvc.perform(as(who, post(url)).contentType(MediaType.APPLICATION_JSON).content(content))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return json.readTree(body);
    }

    String product(UUID who, String name, String category, String unit) throws Exception {
        return created(who, "/families/me/products",
                "{\"name\":\"" + name + "\",\"category\":\"" + category + "\",\"unit\":\"" + unit + "\"}").get("id").asText();
    }

    String store(UUID who, String name) throws Exception {
        return created(who, "/families/me/stores", "{\"name\":\"" + name + "\"}").get("id").asText();
    }

    void purchase(String storeId, String productId) throws Exception {
        created(user, "/families/me/purchases", "{\"date\":\"2026-12-12\",\"storeId\":\"" + storeId
                + "\",\"items\":[{\"productId\":\"" + productId + "\",\"quantity\":\"1\",\"unitPrice\":\"5.00\"}]}");
    }

    void pantry(String productId) throws Exception {
        mockMvc.perform(as(user, post("/families/me/pantry/entries")).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":\"" + productId + "\",\"quantity\":\"2\"}"))
                .andExpect(result -> assertEquals(201, result.getResponse().getStatus()));
    }

    void listItem(String productId) throws Exception {
        created(user, "/families/me/shopping-list/items", "{\"productId\":\"" + productId + "\"}");
    }

    ResultActions putProduct(UUID who, String id, String content) throws Exception {
        return mockMvc.perform(as(who, put("/families/me/products/" + id)).contentType(MediaType.APPLICATION_JSON).content(content));
    }

    ResultActions putStore(UUID who, String id, String content) throws Exception {
        return mockMvc.perform(as(who, put("/families/me/stores/" + id)).contentType(MediaType.APPLICATION_JSON).content(content));
    }

    String row(String id) {
        return jdbc.queryForObject("SELECT name || '|' || category || '|' || unit FROM product WHERE id = ?::uuid", String.class, id);
    }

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
