package com.oraculum.backend.shoppinglist;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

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
class ShoppingListMutationIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private ShoppingListService shoppingList;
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
        insertProduct(product, family);
        insertProduct(otherProduct, otherFamily);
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
    void changesStatusInBothDirectionsAndRemovesOnlyTheListItem() throws Exception {
        UUID itemId = addItem(family, product);
        mockMvc.perform(patch("/families/me/shopping-list/items/{itemId}/status", itemId).cookie(cookie())
                        .contentType("application/json").content("{\"status\":\"completed\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("completed"));
        mockMvc.perform(patch("/families/me/shopping-list/items/{itemId}/status", itemId).cookie(cookie())
                        .contentType("application/json").content("{\"status\":\"necessary\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("necessary"));
        mockMvc.perform(delete("/families/me/shopping-list/items/{itemId}", itemId).cookie(cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deleted").value(true));
        assertEquals(0, countItems(family));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM product WHERE id = ?", Integer.class, product));
    }

    @Test
    void cannotChangeOrRemoveAnItemFromAnotherFamily() throws Exception {
        UUID foreignItem = UUID.randomUUID();
        jdbc.update("INSERT INTO shopping_list_item (id, family_id, product_id, status) VALUES (?, ?, ?, ?)",
                foreignItem, otherFamily, otherProduct, "necessary");
        mockMvc.perform(patch("/families/me/shopping-list/items/{itemId}/status", foreignItem).cookie(cookie())
                        .contentType("application/json").content("{\"status\":\"completed\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        mockMvc.perform(delete("/families/me/shopping-list/items/{itemId}", foreignItem).cookie(cookie()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        assertEquals(1, countItems(otherFamily));
    }

    @Test
    void rejectsInvalidMutationPayloadsWithoutChangingTheItem() throws Exception {
        UUID itemId = addItem(family, product);
        mockMvc.perform(patch("/families/me/shopping-list/items/{itemId}/status", itemId).cookie(cookie())
                        .contentType("application/json").content("{\"status\":\"purchased\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        mockMvc.perform(patch("/families/me/shopping-list/items/{itemId}/status", itemId).cookie(cookie())
                        .contentType("application/json")
                        .content("{\"status\":\"completed\",\"familyId\":\"" + otherFamily + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        mockMvc.perform(delete("/families/me/shopping-list/items/{itemId}", itemId).cookie(cookie())
                        .param("familyId", otherFamily.toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        assertEquals(1, countItems(family));
        assertEquals("necessary", jdbc.queryForObject(
                "SELECT status FROM shopping_list_item WHERE family_id = ? AND id = ?",
                String.class, family, itemId));
    }

    @Test
    void concurrentDuplicateAddsKeepOneItem() throws Exception {
        int workers = 2;
        var executor = Executors.newFixedThreadPool(workers);
        var ready = new CountDownLatch(workers);
        var start = new CountDownLatch(1);
        try {
            var first = executor.submit(() -> addConcurrently(ready, start));
            var second = executor.submit(() -> addConcurrently(ready, start));
            ready.await(5, TimeUnit.SECONDS);
            start.countDown();
            var firstResult = first.get(10, TimeUnit.SECONDS);
            var secondResult = second.get(10, TimeUnit.SECONDS);
            assertEquals(firstResult.item().id(), secondResult.item().id());
            assertEquals(1, countItems(family));
        } finally {
            executor.shutdownNow();
        }
    }

    private ShoppingListService.AddResult addConcurrently(CountDownLatch ready, CountDownLatch start)
            throws InterruptedException {
        ready.countDown();
        start.await();
        return shoppingList.add(user, product);
    }

    private UUID addItem(UUID familyId, UUID productId) {
        return shoppingList.add(user, productId).item().id();
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(user));
    }

    private void insertProduct(UUID productId, UUID familyId) {
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                productId, familyId, "Rice", "pantry_staples", "quilograma");
    }

    private int countItems(UUID familyId) {
        return jdbc.queryForObject("SELECT count(*) FROM shopping_list_item WHERE family_id = ?",
                Integer.class, familyId);
    }
}
