package com.oraculum.backend.shoppinglist;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class ShoppingListListIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    private UUID user;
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
        jdbc.update("DELETE FROM shopping_list_item WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM product WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
    }

    @Test
    void returnsEmptyListAndRejectsFamilyOverrides() throws Exception {
        mockMvc.perform(get("/families/me/shopping-list").cookie(cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(get("/families/me/shopping-list").cookie(cookie())
                        .param("familyId", otherFamily.toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        mockMvc.perform(get("/families/me/shopping-list"))
                .andExpect(status().isForbidden());
    }

    @Test
    void returnsOnlyItemsOfCurrentFamilyWithTheirCurrentStatuses() throws Exception {
        UUID neededItem = insertItem(family, product, ShoppingListStatus.NECESSARY);
        UUID foreignItem = insertItem(otherFamily, otherProduct, ShoppingListStatus.COMPLETED);

        mockMvc.perform(get("/families/me/shopping-list").cookie(cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(neededItem.toString()))
                .andExpect(jsonPath("$[0].productId").value(product.toString()))
                .andExpect(jsonPath("$[0].name").value("Milk"))
                .andExpect(jsonPath("$[0].status").value("necessary"))
                .andExpect(jsonPath("$[?(@.id == '" + foreignItem + "')]").isEmpty());
    }

    @Test
    void missingFamilyIsNotPresentedAsAnEmptyList() throws Exception {
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        mockMvc.perform(get("/families/me/shopping-list").cookie(cookie()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"))
                .andExpect(jsonPath("$.error").isString());
        assertEquals(0, jdbc.queryForObject(
                "SELECT count(*) FROM shopping_list_item WHERE family_id = ?", Integer.class, family));
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(user));
    }

    private void insertProduct(UUID productId, UUID familyId, String name) {
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                productId, familyId, name, "pantry_staples", "unidade");
    }

    private UUID insertItem(UUID familyId, UUID productId, ShoppingListStatus itemStatus) {
        UUID itemId = UUID.randomUUID();
        jdbc.update("INSERT INTO shopping_list_item (id, family_id, product_id, status) VALUES (?, ?, ?, ?)",
                itemId, familyId, productId, itemStatus.value());
        return itemId;
    }
}
