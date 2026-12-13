package com.oraculum.backend.shoppinglist;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class ShoppingListCycleIntegrationTest {
    private static final String ITEMS = "/families/me/shopping-list/items/";
    private static final String FINISH = "/families/me/shopping-list/finish";
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    private UUID user;
    private UUID family;
    private UUID otherFamily;
    private UUID store;
    private UUID fixedProduct;
    private UUID plainProduct;
    private UUID doneProduct;
    private UUID otherProduct;
    private UUID fixedItem;
    private UUID plainItem;
    private UUID doneItem;
    private UUID otherItem;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        family = UUID.randomUUID();
        otherFamily = UUID.randomUUID();
        store = UUID.randomUUID();
        fixedProduct = UUID.randomUUID();
        plainProduct = UUID.randomUUID();
        doneProduct = UUID.randomUUID();
        otherProduct = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", user, user + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", family, "First", otherFamily, "Second");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", user, family);
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?)", store, family, "Market");
        insertProduct(fixedProduct, family, "Rice");
        insertProduct(plainProduct, family, "Milk");
        insertProduct(doneProduct, family, "Beans");
        insertProduct(otherProduct, otherFamily, "Other");
        fixedItem = insertItem(family, fixedProduct, "completed", true);
        plainItem = insertItem(family, plainProduct, "necessary", false);
        doneItem = insertItem(family, doneProduct, "completed", false);
        otherItem = insertItem(otherFamily, otherProduct, "completed", true);
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM receipt_description_mapping WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM purchase_item WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM purchase WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM shopping_list_item WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM product WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM store WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
    }

    @Test
    void itemsAreNotFixedByDefaultAndFixedIsPersisted() throws Exception {
        UUID added = UUID.randomUUID();
        insertProduct(added, family, "Salt");
        mockMvc.perform(post("/families/me/shopping-list/items").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"productId\":\"" + added + "\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.fixed").value(false));
        mockMvc.perform(patch(ITEMS + plainItem + "/fixed").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"fixed\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.fixed").value(true));
        mockMvc.perform(patch(ITEMS + plainItem + "/fixed").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"fixed\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.fixed").value(true));
        assertEquals(true, fixed(plainItem));
        mockMvc.perform(patch(ITEMS + plainItem + "/fixed").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"fixed\":false}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.fixed").value(false));
        assertEquals(false, fixed(plainItem));
    }

    @Test
    void readdingAFixedItemKeepsItFixedWithoutDuplicating() throws Exception {
        mockMvc.perform(post("/families/me/shopping-list/items").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"productId\":\"" + fixedProduct + "\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.fixed").value(true));
        assertEquals(1, count(family, fixedProduct));
    }

    @Test
    void rejectsInvalidFixedRequestsAndForeignOrMissingItems() throws Exception {
        for (String invalid : new String[] {"{\"fixed\":\"true\"}", "{\"fixed\":null}", "{}", "[]",
            "{\"fixed\":true,\"x\":1}", "{\"fixed\":1}"}) {
            mockMvc.perform(patch(ITEMS + plainItem + "/fixed").cookie(cookie())
                            .contentType(MediaType.APPLICATION_JSON).content(invalid))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        }
        mockMvc.perform(patch(ITEMS + "not-a-uuid/fixed").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"fixed\":true}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch(ITEMS + plainItem + "/fixed?x=1").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"fixed\":true}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch(ITEMS + plainItem + "/fixed").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fixed\":true}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch(ITEMS + otherItem + "/fixed").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"fixed\":false}"))
                .andExpect(status().isConflict());
        mockMvc.perform(patch(ITEMS + UUID.randomUUID() + "/fixed").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"fixed\":false}"))
                .andExpect(status().isConflict());
        assertEquals(false, fixed(plainItem));
        assertEquals(true, fixed(otherItem));
    }

    @Test
    void purchaseKeepsOnlyFixedItemsAsNecessary() throws Exception {
        purchase(manualBody()).andExpect(status().isCreated());
        assertEquals(1, count(family));
        assertEquals("necessary", statusOf(fixedItem));
        assertEquals(true, fixed(fixedItem));
        assertEquals(0, countById(plainItem) + countById(doneItem));
        assertEquals(1, count(otherFamily));
        assertEquals("completed", statusOf(otherItem));
    }

    @Test
    void receiptPurchaseWithNewProductsTriggersTheCycle() throws Exception {
        purchase("{\"date\":\"2026-12-12\",\"newStore\":{\"name\":\"Mercado Exemplo\"},"
                + "\"newProducts\":[{\"key\":\"n1\",\"name\":\"Banana\",\"category\":\"produce\","
                + "\"unit\":\"quilograma\"}],\"items\":[{\"newProductKey\":\"n1\",\"quantity\":\"1\","
                + "\"unitPrice\":\"5.99\"}]}").andExpect(status().isCreated());
        assertEquals(1, count(family));
        assertEquals("necessary", statusOf(fixedItem));
    }

    @Test
    void rejectedPurchaseLeavesTheListUntouched() throws Exception {
        purchase(manualBody().replace("\"1\"", "\"0\"")).andExpect(status().isBadRequest());
        assertEquals(3, count(family));
        assertEquals("completed", statusOf(fixedItem));
        assertEquals(1, countById(plainItem));
    }

    @Test
    void purchaseWithEmptyListSucceeds() throws Exception {
        jdbc.update("DELETE FROM shopping_list_item WHERE family_id = ?", family);
        purchase(manualBody()).andExpect(status().isCreated());
        assertEquals(0, count(family));
    }

    @Test
    void editingOrDeletingAPurchaseDoesNotChangeTheList() throws Exception {
        String response = purchase(manualBody()).andExpect(status().isCreated()).andReturn().getResponse()
                .getContentAsString();
        String id = com.jayway.jsonpath.JsonPath.read(response, "$.id");
        UUID added = UUID.randomUUID();
        insertProduct(added, family, "Salt");
        insertItem(family, added, "completed", false);
        mockMvc.perform(put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content(manualBody()))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/families/me/purchases/" + id).cookie(cookie())).andExpect(status().isNoContent());
        assertEquals(2, count(family));
        assertEquals("necessary", statusOf(fixedItem));
    }

    @Test
    void finishWithoutPurchaseKeepsOnlyFixedItemsAndReturnsTheList() throws Exception {
        mockMvc.perform(post(FINISH).cookie(cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(fixedItem.toString()))
                .andExpect(jsonPath("$[0].status").value("necessary"))
                .andExpect(jsonPath("$[0].fixed").value(true));
        assertEquals(1, count(family));
        assertEquals(0, countById(plainItem) + countById(doneItem));
        assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM purchase WHERE family_id = ?", Integer.class, family));
        assertEquals(1, count(otherFamily));
        assertEquals("completed", statusOf(otherItem));
        mockMvc.perform(post(FINISH).cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void finishWithEmptyListReturnsAnEmptyList() throws Exception {
        jdbc.update("DELETE FROM shopping_list_item WHERE family_id = ?", family);
        mockMvc.perform(post(FINISH).cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void finishRejectsDataUnauthenticatedAndUsersWithoutFamily() throws Exception {
        mockMvc.perform(post(FINISH).cookie(cookie()).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        mockMvc.perform(post(FINISH + "?x=1").cookie(cookie())).andExpect(status().isBadRequest());
        mockMvc.perform(post(FINISH)).andExpect(status().isForbidden());
        UUID lonely = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", lonely, lonely + "@example.test");
        try {
            mockMvc.perform(post(FINISH).cookie(new Cookie("jwt", jwtService.generateToken(lonely))))
                    .andExpect(status().isConflict());
        } finally {
            jdbc.update("DELETE FROM app_user WHERE id = ?", lonely);
        }
        assertEquals(3, count(family));
    }

    private org.springframework.test.web.servlet.ResultActions purchase(String body) throws Exception {
        return mockMvc.perform(post("/families/me/purchases").cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String manualBody() {
        return "{\"date\":\"2026-01-01\",\"storeId\":\"" + store + "\",\"items\":[{\"productId\":\"" + plainProduct
                + "\",\"quantity\":\"1\",\"unitPrice\":\"2.00\"}]}";
    }

    private UUID insertItem(UUID familyId, UUID productId, String status, boolean fixed) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO shopping_list_item (id, family_id, product_id, status, fixed) VALUES (?, ?, ?, ?, ?)",
                id, familyId, productId, status, fixed);
        return id;
    }

    private void insertProduct(UUID id, UUID familyId, String name) {
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                id, familyId, name, "pantry_staples", "quilograma");
    }

    private boolean fixed(UUID id) {
        return jdbc.queryForObject("SELECT fixed FROM shopping_list_item WHERE id = ?", Boolean.class, id);
    }

    private String statusOf(UUID id) {
        return jdbc.queryForObject("SELECT status FROM shopping_list_item WHERE id = ?", String.class, id);
    }

    private int count(UUID familyId) {
        return jdbc.queryForObject("SELECT count(*) FROM shopping_list_item WHERE family_id = ?",
                Integer.class, familyId);
    }

    private int count(UUID familyId, UUID productId) {
        return jdbc.queryForObject("SELECT count(*) FROM shopping_list_item WHERE family_id = ? AND product_id = ?",
                Integer.class, familyId, productId);
    }

    private int countById(UUID id) {
        return jdbc.queryForObject("SELECT count(*) FROM shopping_list_item WHERE id = ?", Integer.class, id);
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(user));
    }
}
