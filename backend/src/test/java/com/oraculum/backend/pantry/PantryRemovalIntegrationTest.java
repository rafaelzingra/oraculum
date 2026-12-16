package com.oraculum.backend.pantry;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;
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
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class PantryRemovalIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private JdbcTemplate jdbc;
    private UUID user;
    private UUID otherUser;
    private UUID family;
    private UUID otherFamily;
    private UUID store;
    private UUID otherStore;
    private LocalDate today;

    @BeforeEach
    void setUp() {
        today = LocalDate.now(PantryService.ZONE);
        user = UUID.randomUUID();
        otherUser = UUID.randomUUID();
        family = UUID.randomUUID();
        otherFamily = UUID.randomUUID();
        store = UUID.randomUUID();
        otherStore = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?), (?, ?)", user, user + "@example.test",
                otherUser, otherUser + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", family, "First", otherFamily, "Second");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?), (?, ?)", user, family, otherUser,
                otherFamily);
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?), (?, ?, ?)", store, family, "Market",
                otherStore, otherFamily, "Other market");
    }

    @AfterEach
    void cleanUp() {
        for (UUID id : List.of(family, otherFamily)) {
            for (String table : List.of("pantry_removal", "pantry_adjustment", "purchase_item", "purchase", "product",
                    "store")) {
                jdbc.update("DELETE FROM " + table + " WHERE family_id = ?", id);
            }
        }
        jdbc.update("DELETE FROM user_family WHERE user_id IN (?, ?)", user, otherUser);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id IN (?, ?)", user, otherUser);
    }

    @Test
    void removeAndUndoAreIdempotentAndLeaveCatalogAndPurchasesIntact() throws Exception {
        UUID rice = product(family, "Rice");
        purchase(family, store, rice, today.minusDays(3));
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(jsonPath("$.length()").value(1));

        for (int i = 0; i < 2; i++) {
            mockMvc.perform(as(user, put(url(rice)))).andExpect(status().isNoContent());
        }
        assertEquals(1, count("SELECT count(*) FROM pantry_removal WHERE family_id = ?", family));
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(as(user, get("/families/me/shopping-list/suggestions")))
                .andExpect(jsonPath("$.length()").value(0));
        assertEquals(1, count("SELECT count(*) FROM product WHERE id = ?", rice));
        assertEquals(1, count("SELECT count(*) FROM purchase WHERE family_id = ?", family));

        for (int i = 0; i < 2; i++) {
            mockMvc.perform(as(user, delete(url(rice)))).andExpect(status().isNoContent());
        }
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void removalHidesEvenWithTodayOrFuturePurchaseAndAdjustmentGets404() throws Exception {
        UUID rice = product(family, "Rice");
        UUID beans = product(family, "Beans");
        purchase(family, store, rice, today);
        purchase(family, store, beans, today.plusDays(5));
        mockMvc.perform(as(user, put(url(rice)))).andExpect(status().isNoContent());
        mockMvc.perform(as(user, put(url(beans)))).andExpect(status().isNoContent());
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(as(user, put("/families/me/pantry/products/" + rice + "/adjustment"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"ran_out\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(as(user, put(url(rice)))).andExpect(status().isNoContent());
    }

    @Test
    void purchaseRegisteredAfterRemovalBringsTheProductBack() throws Exception {
        UUID rice = product(family, "Rice");
        purchase(family, store, rice, today.minusDays(3));
        mockMvc.perform(as(user, put(url(rice)))).andExpect(status().isNoContent());
        // Compra com data antiga, mas registrada depois da remoção.
        purchase(family, store, rice, today.minusDays(200));
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(jsonPath("$.length()").value(1));
        // Remoção posterior a todas as compras volta a esconder.
        jdbc.update("UPDATE pantry_removal SET removed_at = CURRENT_TIMESTAMP + INTERVAL '1 hour'"
                + " WHERE family_id = ?", family);
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void oldAutomaticallyHiddenProductsDisappear() throws Exception {
        UUID rice = product(family, "Rice");
        UUID beans = product(family, "Beans");
        purchase(family, store, rice, today.minusDays(91));
        purchase(family, store, beans, today.minusDays(90));
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Beans"));
    }

    @Test
    void purchaseCreatedAtIsFilledByDefault() {
        UUID rice = product(family, "Rice");
        UUID purchase = purchase(family, store, rice, today);
        assertEquals(1, count("SELECT count(*) FROM purchase WHERE id = ? AND created_at IS NOT NULL", purchase));
    }

    @Test
    void rejectsInvalidMissingAndForeignRequests() throws Exception {
        UUID rice = product(family, "Rice");
        UUID unbought = product(family, "Unbought");
        UUID foreign = product(otherFamily, "Foreign");
        purchase(family, store, rice, today.minusDays(3));
        purchase(otherFamily, otherStore, foreign, today.minusDays(3));
        for (MockHttpServletRequestBuilder method : List.of(put(url(rice)), delete(url(rice)))) {
            mockMvc.perform(as(user, method).param("x", "1")).andExpect(status().isBadRequest());
        }
        mockMvc.perform(as(user, put(url(rice))).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(user, put("/families/me/pantry/products/not-a-uuid/removal")))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(user, delete("/families/me/pantry/products/not-a-uuid/removal")))
                .andExpect(status().isBadRequest());
        for (UUID id : List.of(foreign, unbought, UUID.randomUUID())) {
            mockMvc.perform(as(user, put(url(id)))).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"));
            mockMvc.perform(as(user, delete(url(id)))).andExpect(status().isNotFound());
        }
        mockMvc.perform(put(url(rice))).andExpect(status().isForbidden());
        mockMvc.perform(delete(url(rice))).andExpect(status().isForbidden());
        assertEquals(0, count("SELECT count(*) FROM pantry_removal WHERE family_id IN (?, ?)", family, otherFamily));
    }

    @Test
    void deletingTheProductCascadesTheRemoval() throws Exception {
        UUID rice = product(family, "Rice");
        purchase(family, store, rice, today.minusDays(3));
        mockMvc.perform(as(user, put(url(rice)))).andExpect(status().isNoContent());
        jdbc.update("DELETE FROM purchase_item WHERE product_id = ?", rice);
        jdbc.update("DELETE FROM purchase WHERE family_id = ?", family);
        jdbc.update("DELETE FROM product WHERE id = ?", rice);
        assertEquals(0, count("SELECT count(*) FROM pantry_removal WHERE family_id = ?", family));
    }

    private String url(UUID productId) {
        return "/families/me/pantry/products/" + productId + "/removal";
    }

    private MockHttpServletRequestBuilder as(UUID who, MockHttpServletRequestBuilder request) {
        return request.cookie(new Cookie("jwt", jwtService.generateToken(who)));
    }

    private UUID product(UUID familyId, String name) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, 'other', 'unidade')",
                id, familyId, name);
        return id;
    }

    private UUID purchase(UUID familyId, UUID storeId, UUID productId, LocalDate date) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES (?, ?, ?, ?)", id, familyId,
                date, storeId);
        jdbc.update("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity,"
                + " unit_price) VALUES (?, ?, ?, ?, 0, 'unidade', 1, 1)", UUID.randomUUID(), familyId, id, productId);
        return id;
    }

    private int count(String sql, Object... args) {
        return jdbc.queryForObject(sql, Integer.class, args);
    }
}
