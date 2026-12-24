package com.oraculum.backend.recipe;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import com.oraculum.backend.pantry.PantryService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class RecipeIntegrationTest {
    private static final String URL = "/families/me/recipes/suggestions";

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
            for (String table : List.of("pantry_removal", "pantry_adjustment", "purchase_item", "purchase", "product", "store")) {
                jdbc.update("DELETE FROM " + table + " WHERE family_id = ?", id);
            }
        }
        jdbc.update("DELETE FROM user_family WHERE user_id IN (?, ?)", user, otherUser);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id IN (?, ?)", user, otherUser);
    }

    @Test
    void suggestsRecipesFromRealPurchasesIsolatedByFamily() throws Exception {
        buy(family, store, "Ovos");
        buy(family, store, "Queijo mussarela");
        buy(otherFamily, otherStore, "Macarrão");

        mockMvc.perform(as(user, get(URL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("omelete-de-queijo"))
                .andExpect(jsonPath("$[0].missingCount").value(0))
                .andExpect(jsonPath("$[0].availableCount").value(2))
                .andExpect(jsonPath("$[0].ingredients[0].available").value(true))
                .andExpect(jsonPath("$[?(@.id == 'macarrao-com-queijo')].availableCount").value(1))
                .andExpect(jsonPath("$[?(@.id == 'macarrao-ao-alho-e-oleo')]").isEmpty());
    }

    @Test
    void doesNotCountAHiddenProductAsAvailable() throws Exception {
        buy(family, store, "Ovos");
        buy(family, store, "Queijo mussarela");
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$[0].id").value("omelete-de-queijo"))
                .andExpect(jsonPath("$[0].availableCount").value(2));
        jdbc.update("INSERT INTO pantry_removal (family_id, product_id, removed_at)"
                + " SELECT family_id, id, CURRENT_TIMESTAMP FROM product WHERE family_id = ? AND name = 'Ovos'", family);
        mockMvc.perform(as(user, get(URL)))
                .andExpect(jsonPath("$[?(@.id == 'omelete-de-queijo')].availableCount").value(1))
                .andExpect(jsonPath("$[?(@.id == 'omelete-de-queijo')].ingredients[0].available").value(false));
    }

    @Test
    void returnsEmptyListWithoutProducts() throws Exception {
        mockMvc.perform(as(user, get(URL))).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void rejectsAnonymousNoFamilyAndParameters() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isForbidden());
        mockMvc.perform(as(user, get(URL).param("x", "y"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, get(URL).param("q", "a", "b"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, get(URL).param("q", "a".repeat(81)))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        mockMvc.perform(as(user, get(URL).param("q", " ".repeat(40) + "a" + " ".repeat(40))))
                .andExpect(status().isBadRequest());
        UUID loner = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", loner, loner + "@example.test");
        try {
            mockMvc.perform(as(loner, get(URL))).andExpect(status().isConflict());
        } finally {
            jdbc.update("DELETE FROM app_user WHERE id = ?", loner);
        }
    }

    @Test
    void searchesWholeCatalogWithEmptyPantryAndKeepsBlankQueryAsToday() throws Exception {
        mockMvc.perform(as(user, get(URL).param("q", "LEITÊ")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(10))
                .andExpect(jsonPath("$[?(@.matchedIngredient)]").isNotEmpty());
        mockMvc.perform(as(user, get(URL).param("q", " ")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        buy(family, store, "Ovos");
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$[0].matchedIngredient").doesNotExist());
        mockMvc.perform(as(otherUser, get(URL).param("q", "ovo")))
                .andExpect(jsonPath("$[?(@.availableCount > 0)]").isEmpty());
    }

    private MockHttpServletRequestBuilder as(UUID who, MockHttpServletRequestBuilder request) {
        return request.cookie(new Cookie("jwt", jwtService.generateToken(who)));
    }

    private void buy(UUID familyId, UUID storeId, String name) {
        UUID product = UUID.randomUUID();
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, 'other', 'unidade')",
                product, familyId, name);
        UUID purchase = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES (?, ?, ?, ?)", purchase,
                familyId, today.minusDays(2), storeId);
        jdbc.update("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity,"
                + " unit_price) VALUES (?, ?, ?, ?, 0, 'unidade', 1, 1)", UUID.randomUUID(), familyId, purchase,
                product);
    }
}
