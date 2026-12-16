package com.oraculum.backend.shoppinglist;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class ShoppingListCreateIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @MockitoSpyBean private ShoppingListRepository items;
    private UUID user;
    private UUID member;
    private UUID family;
    private UUID otherFamily;
    private UUID product;
    private UUID otherProduct;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        family = UUID.randomUUID();
        otherFamily = UUID.randomUUID();
        product = UUID.randomUUID();
        otherProduct = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", user, user + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", family, "First", otherFamily, "Second");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", user, family);
        insertProduct(product, family, "Milk");
        insertProduct(otherProduct, otherFamily, "Secret");
    }

    @AfterEach
    void cleanUp() {
        org.mockito.Mockito.reset(items);
        jdbc.update("DELETE FROM shopping_list_item WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM product WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM user_family WHERE user_id IN (?, ?)", user, member);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
        jdbc.update("DELETE FROM app_user WHERE id = ?", member);
    }

    @Test
    void recordsAuthorAndKeepsItWhenAnotherMemberAddsTheSameProduct() throws Exception {
        String body = "{\"productId\":\"" + product + "\"}";
        mockMvc.perform(post("/families/me/shopping-list/items").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.addedByMe").value(true))
                .andExpect(jsonPath("$.addedByEmail").value(user + "@example.test"))
                .andExpect(jsonPath("$.addedAt").isString());
        member = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", member, member + "@example.test");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", member, family);
        mockMvc.perform(post("/families/me/shopping-list/items")
                        .cookie(new Cookie("jwt", jwtService.generateToken(member)))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.addedByMe").value(false))
                .andExpect(jsonPath("$.addedByEmail").value(user + "@example.test"));
        mockMvc.perform(get("/families/me/shopping-list")
                        .cookie(new Cookie("jwt", jwtService.generateToken(member))))
                .andExpect(jsonPath("$[0].addedByMe").value(false));
        jdbc.update("UPDATE shopping_list_item SET added_by = NULL, added_at = NULL WHERE family_id = ?", family);
        mockMvc.perform(get("/families/me/shopping-list").cookie(cookie()))
                .andExpect(jsonPath("$[0].addedAt").doesNotExist())
                .andExpect(jsonPath("$[0].addedByEmail").doesNotExist())
                .andExpect(jsonPath("$[0].addedByMe").value(false));
    }

    @Test
    void addsItemAndReturnsExistingItemForDuplicateRequest() throws Exception {
        String body = "{\"productId\":\"" + product + "\"}";
        var created = mockMvc.perform(post("/families/me/shopping-list/items").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.productId").value(product.toString()))
                .andExpect(jsonPath("$.status").value("necessary"))
                .andReturn();
        String itemId = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(created.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/families/me/shopping-list/items").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(itemId));
        mockMvc.perform(get("/families/me/shopping-list").cookie(cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(1));
        assertEquals(1, countItems(family));
    }

    @Test
    void rejectsMalformedPayloadsAndProductsOutsideFamily() throws Exception {
        String[] invalidBodies = {
            "{}", "null", "[]", "{\"productId\":7}",
            "{\"productId\":\"" + product + "\",\"familyId\":\"" + otherFamily + "\"}", "{"
        };
        for (String body : invalidBodies) {
            mockMvc.perform(post("/families/me/shopping-list/items").cookie(cookie())
                            .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        }
        mockMvc.perform(post("/families/me/shopping-list/items").cookie(cookie())
                        .param("familyId", otherFamily.toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":\"" + product + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        mockMvc.perform(post("/families/me/shopping-list/items").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":\"" + otherProduct + "\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        assertEquals(0, countItems(family));
    }

    @Test
    void requiresAuthenticationAndAnAssociatedFamily() throws Exception {
        String body = "{\"productId\":\"" + product + "\"}";
        mockMvc.perform(post("/families/me/shopping-list/items")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());

        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        mockMvc.perform(post("/families/me/shopping-list/items").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        assertEquals(0, countItems(family));
    }

    @Test
    void rollsBackWhenPersistenceFailsAfterTheInsert() {
        org.mockito.Mockito.doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("failure after insert");
        }).when(items).insertIfMissing(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
        assertThrows(ServletException.class, () -> mockMvc.perform(post("/families/me/shopping-list/items")
                .cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":\"" + product + "\"}")));
        assertEquals(0, countItems(family));
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(user));
    }

    private void insertProduct(UUID productId, UUID familyId, String name) {
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                productId, familyId, name, "pantry_staples", "unidade");
    }

    private int countItems(UUID familyId) {
        return jdbc.queryForObject("SELECT count(*) FROM shopping_list_item WHERE family_id = ?",
                Integer.class, familyId);
    }
}
