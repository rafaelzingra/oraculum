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
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Base dos testes de integração da Feature 019: duas famílias, sessão e criação de dados pela API. */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
abstract class CatalogIntegrationSupport {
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
}
