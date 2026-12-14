package com.oraculum.backend.pantry;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class PantryIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @MockitoSpyBean private JdbcTemplate jdbc;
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
    void estimatesStatusFromPurchasesOrderedByNameAndIsolatedByFamily() throws Exception {
        UUID rice = product(family, "Rice");
        UUID beans = product(family, "Beans");
        UUID never = product(family, "Never bought");
        UUID foreign = product(otherFamily, "Foreign");
        purchase(family, store, rice, today.minusDays(20));
        purchase(family, store, rice, today.minusDays(5));
        purchase(family, store, rice, today.minusDays(5));
        purchase(family, store, beans, today.minusDays(40));
        purchase(otherFamily, otherStore, foreign, today.minusDays(1));

        mockMvc.perform(as(user, get("/families/me/pantry")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].productId").value(beans.toString()))
                .andExpect(jsonPath("$[0].name").value("Beans"))
                .andExpect(jsonPath("$[0].category").value("other"))
                .andExpect(jsonPath("$[0].unit").value("unidade"))
                .andExpect(jsonPath("$[0].status").value("out_of_stock"))
                .andExpect(jsonPath("$[0].adjusted").value(false))
                .andExpect(jsonPath("$[0].lastPurchaseDate").value(today.minusDays(40).toString()))
                .andExpect(jsonPath("$[1].productId").value(rice.toString()))
                .andExpect(jsonPath("$[1].status").value("in_stock"))
                .andExpect(jsonPath("$[1].lastPurchaseDate").value(today.minusDays(5).toString()));
        mockMvc.perform(as(otherUser, get("/families/me/pantry")))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].productId").value(foreign.toString()));
        assertEquals(0, count("SELECT count(*) FROM product WHERE id = ? AND id IN (SELECT product_id FROM purchase_item)", never));
    }

    @Test
    void editingAndDeletingPurchasesIsReflected() throws Exception {
        UUID rice = product(family, "Rice");
        UUID first = purchase(family, store, rice, today.minusDays(60));
        UUID second = purchase(family, store, rice, today.minusDays(5));
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(jsonPath("$[0].status").value("in_stock"));
        jdbc.update("UPDATE purchase SET purchase_date = ? WHERE id = ?", today.minusDays(40), second);
        mockMvc.perform(as(user, get("/families/me/pantry")))
                .andExpect(jsonPath("$[0].lastPurchaseDate").value(today.minusDays(40).toString()))
                .andExpect(jsonPath("$[0].status").value("out_of_stock"));
        jdbc.update("DELETE FROM purchase_item WHERE purchase_id = ?", first);
        jdbc.update("DELETE FROM purchase WHERE id = ?", first);
        mockMvc.perform(as(user, get("/families/me/pantry")))
                .andExpect(jsonPath("$[0].lastPurchaseDate").value(today.minusDays(40).toString()));
    }

    @Test
    void adjustsReplacesAndInvalidatesWithANewPurchase() throws Exception {
        UUID rice = product(family, "Rice");
        purchase(family, store, rice, today.minusDays(60));
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(jsonPath("$[0].status").value("out_of_stock"));

        adjust(user, rice, "{\"action\":\"still_have\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.productId").value(rice.toString()))
                .andExpect(jsonPath("$.status").value("in_stock"))
                .andExpect(jsonPath("$.adjusted").value(true));
        adjust(user, rice, "{\"action\":\"ran_out\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("out_of_stock")).andExpect(jsonPath("$.adjusted").value(true));
        assertEquals(1, count("SELECT count(*) FROM pantry_adjustment WHERE product_id = ?", rice));
        assertEquals(today, jdbc.queryForObject("SELECT adjusted_on FROM pantry_adjustment WHERE product_id = ?",
                LocalDate.class, rice));
        mockMvc.perform(as(user, get("/families/me/pantry")))
                .andExpect(jsonPath("$[0].status").value("out_of_stock")).andExpect(jsonPath("$[0].adjusted").value(true));

        purchase(family, store, rice, today);
        mockMvc.perform(as(user, get("/families/me/pantry")))
                .andExpect(jsonPath("$[0].status").value("in_stock")).andExpect(jsonPath("$[0].adjusted").value(false));
    }

    @Test
    void rejectsInvalidRequestsAndHidesOtherFamiliesProducts() throws Exception {
        UUID rice = product(family, "Rice");
        UUID unbought = product(family, "Unbought");
        UUID foreign = product(otherFamily, "Foreign");
        purchase(family, store, rice, today.minusDays(3));
        purchase(otherFamily, otherStore, foreign, today.minusDays(3));

        for (String content : List.of("{}", "[]", "null", "{\"action\":\"other\"}", "{\"action\":1}",
                "{\"action\":null}", "{\"action\":\"ran_out\",\"familyId\":\"" + otherFamily + "\"}", "{")) {
            adjust(user, rice, content).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("MUTATION_REJECTED")).andExpect(jsonPath("$.error").isString());
        }
        mockMvc.perform(as(user, put("/families/me/pantry/products/not-a-uuid/adjustment"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"ran_out\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(user, put("/families/me/pantry/products/" + rice + "/adjustment")).param("x", "1")
                .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"ran_out\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(user, get("/families/me/pantry")).param("familyId", otherFamily.toString()))
                .andExpect(status().isBadRequest());

        String expected = null;
        for (UUID id : List.of(foreign, unbought, UUID.randomUUID())) {
            String body = adjust(user, id, "{\"action\":\"ran_out\"}").andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND")).andReturn().getResponse().getContentAsString();
            if (expected == null) {
                expected = body;
            }
            assertEquals(expected, body);
        }
        mockMvc.perform(get("/families/me/pantry")).andExpect(status().isForbidden());
        mockMvc.perform(put("/families/me/pantry/products/" + rice + "/adjustment")
                .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"ran_out\"}"))
                .andExpect(status().isForbidden());
        assertEquals(0, count("SELECT count(*) FROM pantry_adjustment WHERE family_id IN (?, ?)", family, otherFamily));
    }

    @Test
    void usersWithoutFamilyGetConflict() throws Exception {
        UUID loner = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", loner, loner + "@example.test");
        try {
            mockMvc.perform(as(loner, get("/families/me/pantry"))).andExpect(status().isConflict());
            adjust(loner, UUID.randomUUID(), "{\"action\":\"ran_out\"}").andExpect(status().isConflict());
        } finally {
            jdbc.update("DELETE FROM app_user WHERE id = ?", loner);
        }
    }

    @Test
    void deletingAProductRemovesItsAdjustmentWithoutKeyErrors() throws Exception {
        UUID rice = product(family, "Rice");
        purchase(family, store, rice, today.minusDays(3));
        adjust(user, rice, "{\"action\":\"ran_out\"}").andExpect(status().isOk());
        jdbc.update("DELETE FROM purchase_item WHERE product_id = ?", rice);
        jdbc.update("DELETE FROM purchase WHERE family_id = ?", family);
        jdbc.update("DELETE FROM product WHERE id = ?", rice);
        assertEquals(0, count("SELECT count(*) FROM pantry_adjustment WHERE family_id = ?", family));
    }

    @Test
    void oldEntryTableNoLongerExists() {
        assertEquals(0, count("SELECT count(*) FROM information_schema.tables WHERE table_name = 'pantry_entry'"
                + " AND table_schema = current_schema()"));
        assertEquals(1, count("SELECT count(*) FROM information_schema.tables WHERE table_name = 'pantry_adjustment'"
                + " AND table_schema = current_schema()"));
    }

    @Test
    void aggregatedQueryDoesNotGrowWithTheNumberOfProducts() throws Exception {
        UUID first = product(family, "Product 0");
        purchase(family, store, first, today.minusDays(5));
        Mockito.clearInvocations(jdbc);
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        int single = Mockito.mockingDetails(jdbc).getInvocations().size();

        UUID purchase = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES (?, ?, ?, ?)", purchase,
                family, today.minusDays(9), store);
        List<Object[]> products = new ArrayList<>();
        List<Object[]> items = new ArrayList<>();
        for (int i = 1; i < 500; i++) {
            UUID id = UUID.randomUUID();
            products.add(new Object[] {id, family, "Product " + i});
            items.add(new Object[] {UUID.randomUUID(), family, purchase, id, i});
        }
        jdbc.batchUpdate("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, 'other', 'unidade')",
                products);
        jdbc.batchUpdate("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity,"
                + " unit_price) VALUES (?, ?, ?, ?, ?, 'unidade', 1, 1)", items);
        Mockito.clearInvocations(jdbc);
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(500));
        assertEquals(single, Mockito.mockingDetails(jdbc).getInvocations().size());
    }

    @Test
    void queryCountStaysConstantWithRemovedAndHiddenProducts() throws Exception {
        UUID first = product(family, "Product 0");
        purchase(family, store, first, today.minusDays(5));
        jdbc.update("INSERT INTO pantry_removal (family_id, product_id, removed_at) VALUES (?, ?, CURRENT_TIMESTAMP)",
                family, first);
        Mockito.clearInvocations(jdbc);
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        int single = Mockito.mockingDetails(jdbc).getInvocations().size();

        UUID purchase = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES (?, ?, ?, ?)", purchase,
                family, today.minusDays(9), store);
        List<Object[]> products = new ArrayList<>();
        List<Object[]> items = new ArrayList<>();
        List<Object[]> removals = new ArrayList<>();
        for (int i = 1; i < 200; i++) {
            UUID id = UUID.randomUUID();
            products.add(new Object[] {id, family, "Product " + i});
            items.add(new Object[] {UUID.randomUUID(), family, purchase, id, i});
            if (i % 2 == 0) {
                removals.add(new Object[] {family, id});
            }
        }
        jdbc.batchUpdate("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, 'other', 'unidade')",
                products);
        jdbc.batchUpdate("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity,"
                + " unit_price) VALUES (?, ?, ?, ?, ?, 'unidade', 1, 1)", items);
        jdbc.batchUpdate("INSERT INTO pantry_removal (family_id, product_id, removed_at) VALUES (?, ?, CURRENT_TIMESTAMP)",
                removals);
        Mockito.clearInvocations(jdbc);
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(100));
        assertEquals(single, Mockito.mockingDetails(jdbc).getInvocations().size());
    }

    private ResultActions adjust(UUID who, UUID productId, String content) throws Exception {
        return mockMvc.perform(as(who, put("/families/me/pantry/products/" + productId + "/adjustment"))
                .contentType(MediaType.APPLICATION_JSON).content(content));
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder as(UUID who,
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request) {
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
