package com.oraculum.backend.shoppinglist;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import com.oraculum.backend.pantry.PantryService;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class ShoppingSuggestionIntegrationTest {
    private static final String URL = "/families/me/shopping-list/suggestions";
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
            for (String table : List.of("shopping_list_item", "shopping_list_cycle", "shopping_suggestion_dismissal", "pantry_adjustment",
                    "purchase_item", "purchase", "product", "store")) {
                jdbc.update("DELETE FROM " + table + " WHERE family_id = ?", id);
            }
        }
        jdbc.update("DELETE FROM user_family WHERE user_id IN (?, ?)", user, otherUser);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id IN (?, ?)", user, otherUser);
    }

    @Test
    void suggestsFromRealPurchasesIsolatedByFamilyAndOrdered() throws Exception {
        UUID rice = product(family, "Rice");
        UUID beans = product(family, "Beans");
        UUID salt = product(family, "Salt");
        UUID foreign = product(otherFamily, "Foreign");
        purchase(family, store, rice, today.minusDays(90));
        purchase(family, store, rice, today.minusDays(60));
        purchase(family, store, beans, today.minusDays(60));
        purchase(family, store, beans, today.minusDays(30));
        purchase(family, store, salt, today.minusDays(100));
        purchase(otherFamily, otherStore, foreign, today.minusDays(90));
        purchase(otherFamily, otherStore, foreign, today.minusDays(60));

        mockMvc.perform(as(user, get(URL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].productId").value(rice.toString()))
                .andExpect(jsonPath("$[0].name").value("Rice"))
                .andExpect(jsonPath("$[0].category").value("other"))
                .andExpect(jsonPath("$[0].unit").value("unidade"))
                .andExpect(jsonPath("$[0].reason").value("out_of_stock"))
                .andExpect(jsonPath("$[1].productId").value(beans.toString()))
                .andExpect(jsonPath("$[1].reason").value("running_low"));
        mockMvc.perform(as(otherUser, get(URL)))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].productId").value(foreign.toString()));
    }

    @Test
    void ranOutAdjustmentSuggestsASinglePurchaseProductAndStillHaveRemovesIt() throws Exception {
        UUID rice = product(family, "Rice");
        purchase(family, store, rice, today.minusDays(60));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(0));
        jdbc.update("INSERT INTO pantry_adjustment (family_id, product_id, action, adjusted_on) VALUES (?, ?, 'ran_out', ?)",
                family, rice, today);
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(1));
        jdbc.update("UPDATE pantry_adjustment SET action = 'still_have' WHERE product_id = ?", rice);
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void keepThroughTheListRouteRemovesTheSuggestionAndTheCycleBringsItBack() throws Exception {
        UUID rice = product(family, "Rice");
        purchase(family, store, rice, today.minusDays(90));
        purchase(family, store, rice, today.minusDays(60));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(as(user, post("/families/me/shopping-list/items")).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":\"" + rice + "\"}")).andExpect(status().isCreated());
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(as(user, post("/families/me/shopping-list/finish"))).andExpect(status().isOk());
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void dismissalRowHidesTheSuggestionUntilALaterPurchase() throws Exception {
        UUID rice = product(family, "Rice");
        purchase(family, store, rice, today.minusDays(200));
        purchase(family, store, rice, today.minusDays(100));
        jdbc.update("INSERT INTO shopping_suggestion_dismissal (family_id, product_id, dismissed_on) VALUES (?, ?, ?)",
                family, rice, today);
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(0));
        purchase(family, store, rice, today.minusDays(30));
        purchase(family, store, rice, today.minusDays(1));
        jdbc.update("UPDATE shopping_suggestion_dismissal SET dismissed_on = ?", today.minusDays(1));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void recurringDismissalWithoutTimestampFollowsTheDateRule() throws Exception {
        UUID rice = product(family, "Rice");
        for (int days : new int[] {90, 60, 30, 1}) {
            purchase(family, store, rice, today.minusDays(days));
        }
        jdbc.update("INSERT INTO shopping_suggestion_dismissal (family_id, product_id, dismissed_on) VALUES (?, ?, ?)",
                family, rice, today.minusDays(1));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].reason").value("recurring"));
    }

    @Test
    void registeringAPurchaseBringsBackADismissedRecurringSuggestion() throws Exception {
        UUID milk = product(family, "Milk");
        purchase(family, store, milk, today.minusDays(50));
        purchase(family, store, milk, today.minusDays(25));
        purchase(family, store, milk, today.minusDays(2));
        mockMvc.perform(as(user, put(dismissal(milk)))).andExpect(status().isNoContent());
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(as(user, post("/families/me/purchases")).contentType(MediaType.APPLICATION_JSON)
                .content("{\"date\":\"" + today + "\",\"storeId\":\"" + store + "\",\"items\":[{\"productId\":\""
                        + milk + "\",\"quantity\":\"1\",\"unitPrice\":\"5.00\"}]}"))
                .andExpect(status().isCreated());
        assertEquals(1, count("SELECT count(*) FROM shopping_list_cycle WHERE family_id = ?", family));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].reason").value("recurring"));
    }

    @Test
    void recurringProductIsSuggestedAndComesBackAfterFinishingTheList() throws Exception {
        UUID milk = product(family, "Milk");
        purchase(family, store, milk, today.minusDays(50));
        purchase(family, store, milk, today.minusDays(25));
        purchase(family, store, milk, today.minusDays(2));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].reason").value("recurring"));

        mockMvc.perform(as(user, put(dismissal(milk)))).andExpect(status().isNoContent());
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(0));
        assertEquals(1, count("SELECT count(*) FROM shopping_suggestion_dismissal WHERE dismissed_at IS NOT NULL"
                + " AND product_id = ?", milk));

        mockMvc.perform(as(user, post("/families/me/shopping-list/finish"))).andExpect(status().isOk());
        assertEquals(1, count("SELECT count(*) FROM shopping_list_cycle WHERE family_id = ?", family));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].reason").value("recurring"));
        mockMvc.perform(as(otherUser, get(URL))).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void recurringProductWithTwoPurchasesIsNotSuggested() throws Exception {
        UUID milk = product(family, "Milk");
        purchase(family, store, milk, today.minusDays(25));
        purchase(family, store, milk, today.minusDays(2));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void rejectsQueryAndUnauthenticatedAndUsersWithoutFamily() throws Exception {
        mockMvc.perform(as(user, get(URL)).param("familyId", otherFamily.toString()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        mockMvc.perform(get(URL)).andExpect(status().isForbidden());
        UUID loner = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", loner, loner + "@example.test");
        try {
            mockMvc.perform(as(loner, get(URL))).andExpect(status().isConflict());
        } finally {
            jdbc.update("DELETE FROM app_user WHERE id = ?", loner);
        }
    }

    @Test
    void deletingAProductRemovesItsDismissalWithoutKeyErrors() {
        UUID rice = product(family, "Rice");
        jdbc.update("INSERT INTO shopping_suggestion_dismissal (family_id, product_id, dismissed_on) VALUES (?, ?, ?)",
                family, rice, today);
        jdbc.update("DELETE FROM product WHERE id = ?", rice);
        assertEquals(0, count("SELECT count(*) FROM shopping_suggestion_dismissal WHERE family_id = ?", family));
    }

    @Test
    void sqlStatementsDoNotGrowWithTheNumberOfProducts() throws Exception {
        UUID first = product(family, "Product 0");
        purchase(family, store, first, today.minusDays(90));
        purchase(family, store, first, today.minusDays(60));
        Mockito.clearInvocations(jdbc);
        mockMvc.perform(as(user, get(URL))).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        int single = Mockito.mockingDetails(jdbc).getInvocations().size();

        UUID older = UUID.randomUUID();
        UUID newer = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES (?, ?, ?, ?), (?, ?, ?, ?)",
                older, family, today.minusDays(90), store, newer, family, today.minusDays(60), store);
        List<Object[]> products = new ArrayList<>();
        List<Object[]> items = new ArrayList<>();
        for (int i = 1; i < 500; i++) {
            UUID id = UUID.randomUUID();
            products.add(new Object[] {id, family, "Product " + i});
            items.add(new Object[] {UUID.randomUUID(), family, older, id, i});
            items.add(new Object[] {UUID.randomUUID(), family, newer, id, i});
        }
        jdbc.batchUpdate("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, 'other', 'unidade')",
                products);
        jdbc.batchUpdate("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity,"
                + " unit_price) VALUES (?, ?, ?, ?, ?, 'unidade', 1, 1)", items);
        Mockito.clearInvocations(jdbc);
        mockMvc.perform(as(user, get(URL))).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(500));
        assertEquals(single, Mockito.mockingDetails(jdbc).getInvocations().size());
    }

    @Test
    void dismissalIsIdempotentRemovesTheSuggestionAnd() throws Exception {
        UUID rice = product(family, "Rice");
        purchase(family, store, rice, today.minusDays(90));
        purchase(family, store, rice, today.minusDays(60));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(as(user, put(dismissal(rice)))).andExpect(status().isNoContent());
        mockMvc.perform(as(user, put(dismissal(rice)))).andExpect(status().isNoContent());
        assertEquals(1, count("SELECT count(*) FROM shopping_suggestion_dismissal WHERE product_id = ?", rice));
        assertEquals(today, jdbc.queryForObject("SELECT dismissed_on FROM shopping_suggestion_dismissal"
                + " WHERE product_id = ?", LocalDate.class, rice));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void dismissalIsInvalidatedByALaterPurchaseThatIsStillLow() throws Exception {
        UUID rice = product(family, "Rice");
        purchase(family, store, rice, today.minusDays(100));
        purchase(family, store, rice, today.minusDays(70));
        mockMvc.perform(as(user, put(dismissal(rice)))).andExpect(status().isNoContent());
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(0));
        jdbc.update("UPDATE shopping_suggestion_dismissal SET dismissed_on = ?", today.minusDays(80));
        mockMvc.perform(as(user, get(URL))).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void dismissalRejectsInvalidRequestsAndHidesOtherFamiliesProducts() throws Exception {
        UUID rice = product(family, "Rice");
        UUID foreign = product(otherFamily, "Foreign");
        mockMvc.perform(as(user, put(URL + "/not-a-uuid/dismissal"))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        mockMvc.perform(as(user, put(dismissal(rice))).param("x", "1")).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, put(dismissal(rice))).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        String expected = null;
        for (UUID id : List.of(foreign, UUID.randomUUID())) {
            String body = mockMvc.perform(as(user, put(dismissal(id)))).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND")).andReturn().getResponse().getContentAsString();
            expected = expected == null ? body : expected;
            assertEquals(expected, body);
        }
        mockMvc.perform(put(dismissal(rice))).andExpect(status().isForbidden());
        assertEquals(0, count("SELECT count(*) FROM shopping_suggestion_dismissal WHERE family_id IN (?, ?)", family,
                otherFamily));
        UUID loner = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", loner, loner + "@example.test");
        try {
            mockMvc.perform(as(loner, put(dismissal(rice)))).andExpect(status().isConflict());
        } finally {
            jdbc.update("DELETE FROM app_user WHERE id = ?", loner);
        }
    }

    private String dismissal(UUID productId) {
        return URL + "/" + productId + "/dismissal";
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
