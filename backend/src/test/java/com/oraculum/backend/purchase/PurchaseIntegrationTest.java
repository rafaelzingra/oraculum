package com.oraculum.backend.purchase;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.reset;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import org.springframework.boot.test.mock.mockito.SpyBean;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class PurchaseIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @SpyBean private PurchaseRepository purchases;
    private UUID user;
    private UUID family;
    private UUID otherFamily;
    private UUID store;
    private UUID otherStore;
    private UUID product;
    private UUID otherProduct;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        family = UUID.randomUUID();
        otherFamily = UUID.randomUUID();
        store = UUID.randomUUID();
        otherStore = UUID.randomUUID();
        product = UUID.randomUUID();
        otherProduct = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", user, user + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", family, "First", otherFamily, "Second");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", user, family);
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?), (?, ?, ?)",
                store, family, "Market", otherStore, otherFamily, "Secret");
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)",
                product, family, "Milk", "dairy_eggs_deli", "litro", otherProduct, otherFamily, "Secret", "dairy_eggs_deli", "litro");
        jdbc.update("INSERT INTO shopping_list_item (id, family_id, product_id) VALUES (?, ?, ?)",
                UUID.randomUUID(), family, product);
    }

    @AfterEach
    void cleanUp() {
        reset(purchases);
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
    void persistsExactRepeatedItemsAndListsOnlyCurrentFamily() throws Exception {
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                            .content(body(store, product)))
                    .andExpect(status().isCreated()).andExpect(jsonPath("$.id").isString())
                    .andExpect(jsonPath("$.store.id").value(store.toString()))
                    .andExpect(jsonPath("$.items.length()").value(2))
                    .andExpect(jsonPath("$.items[0].quantity").value("1.500"))
                    .andExpect(jsonPath("$.items[0].unitPrice").value("0.00"))
                    .andExpect(jsonPath("$.itemCount").value(2)).andExpect(jsonPath("$.total").value("6.80"));
        }
        mockMvc.perform(get("/families/me/purchases").cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].items.length()").value(2))
                .andExpect(jsonPath("$[0].items[0].product.id").value(product.toString()));
        assertEquals(2, count("purchase"));
        assertEquals(4, count("purchase_item"));
        assertEquals(1, count("shopping_list_item"));
    }

    @Test
    void rejectsUnavailableReferencesIdenticallyAndInvalidRequests() throws Exception {
        String missing = mockMvc.perform(post("/families/me/purchases").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body(UUID.randomUUID(), product)))
                .andExpect(status().isBadRequest()).andReturn().getResponse().getContentAsString();
        String foreign = mockMvc.perform(post("/families/me/purchases").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body(otherStore, otherProduct)))
                .andExpect(status().isBadRequest()).andReturn().getResponse().getContentAsString();
        assertEquals(missing, foreign);
        String missingProduct = mockMvc.perform(post("/families/me/purchases").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body(store, UUID.randomUUID())))
                .andExpect(status().isBadRequest()).andReturn().getResponse().getContentAsString();
        String foreignProduct = mockMvc.perform(post("/families/me/purchases").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body(store, otherProduct)))
                .andExpect(status().isBadRequest()).andReturn().getResponse().getContentAsString();
        assertEquals(missing, missingProduct);
        assertEquals(missing, foreignProduct);
        for (String invalid : new String[] {
            body(store, product).replace("\"1.500\"", "\"0\""),
            body(store, product).replace("\"0.00\"", "\"1.234\""),
            body(store, product).replace("2026-01-01", "2026-02-29"),
            body(store, product).replace("\"date\":", "\"familyId\":\"" + otherFamily + "\",\"date\":"),
            "{\"date\":\"2026-01-01\",\"storeId\":\"" + store + "\",\"items\":[]}"}) {
            mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                            .content(invalid))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        }
        mockMvc.perform(get("/families/me/purchases")).andExpect(status().isForbidden());
        mockMvc.perform(get("/families/me/purchases").cookie(cookie()).param("familyId", otherFamily.toString()))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/families/me/purchases").cookie(cookie()).param("familyId", otherFamily.toString())
                        .contentType(MediaType.APPLICATION_JSON).content(body(store, product)))
                .andExpect(status().isBadRequest());
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        mockMvc.perform(get("/families/me/purchases").cookie(cookie())).andExpect(status().isConflict());
        mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(store, product))).andExpect(status().isConflict());
        assertEquals(0, count("purchase"));
    }

    @Test
    void rollsBackWhenItemInsertionFails() {
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("failure after item insert");
        }).when(purchases).insertItem(any());
        assertThrows(ServletException.class, () -> mockMvc.perform(post("/families/me/purchases").cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON).content(body(store, product))));
        assertEquals(0, count("purchase"));
        assertEquals(0, count("purchase_item"));
    }

    @Test
    void neverReturnsAnotherFamiliesPurchases() throws Exception {
        UUID foreignPurchase = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES (?, ?, ?, ?)",
                foreignPurchase, otherFamily, java.time.LocalDate.of(2026, 1, 1), otherStore);
        jdbc.update("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity, unit_price)"
                        + " VALUES (?, ?, ?, ?, 0, 'litro', 1, 1)",
                UUID.randomUUID(), otherFamily, foreignPurchase, otherProduct);
        mockMvc.perform(get("/families/me/purchases").cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void listsNewestDateFirstWithCountAndTotal() throws Exception {
        for (String date : new String[] {"2026-01-05", "2026-03-01", "2026-02-01"}) {
            mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                            .content(body(store, product).replace("2026-01-01", date)))
                    .andExpect(status().isCreated());
        }
        mockMvc.perform(get("/families/me/purchases").cookie(cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].date").value("2026-03-01"))
                .andExpect(jsonPath("$[1].date").value("2026-02-01"))
                .andExpect(jsonPath("$[2].date").value("2026-01-05"))
                .andExpect(jsonPath("$[0].itemCount").value(2))
                .andExpect(jsonPath("$[0].total").value("6.80"));
    }

    @Test
    void editsPurchaseAtomicallyKeepingAccessKeyAndUsingCurrentUnit() throws Exception {
        UUID id = UUID.randomUUID();
        String key = "35" + "0".repeat(42);
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id, access_key) VALUES (?, ?, ?, ?, ?)",
                id, family, java.time.LocalDate.of(2026, 1, 1), store, key);
        jdbc.update("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity, unit_price)"
                + " VALUES (?, ?, ?, ?, 0, 'kg', 1, 1)", UUID.randomUUID(), family, id, product);
        String edited = "{\"date\":\"2026-02-02\",\"storeId\":\"" + store + "\",\"items\":["
                + "{\"productId\":\"" + product + "\",\"quantity\":\"2\",\"unitPrice\":\"3.10\"}]}";
        mockMvc.perform(put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content(edited))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.date").value("2026-02-02")).andExpect(jsonPath("$.itemCount").value(1))
                .andExpect(jsonPath("$.total").value("6.20")).andExpect(jsonPath("$.items[0].product.unit").value("litro"));
        assertEquals("litro", jdbc.queryForObject("SELECT unit FROM purchase_item WHERE purchase_id = ?", String.class, id));
        assertEquals(key, jdbc.queryForObject("SELECT access_key FROM purchase WHERE id = ?", String.class, id));
        for (String invalid : new String[] {edited.replace("\"2\"", "\"0\""), edited.replace(store.toString(), otherStore.toString()),
            edited.replace(product.toString(), otherProduct.toString()), edited.replace("\"items\"", "\"newStore\":{},\"items\"")}) {
            mockMvc.perform(put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                            .content(invalid)).andExpect(status().isBadRequest());
        }
        assertEquals("2026-02-02", jdbc.queryForObject("SELECT purchase_date::text FROM purchase WHERE id = ?", String.class, id));
        assertEquals(1, count("purchase_item"));
        mockMvc.perform(put("/families/me/purchases/" + UUID.randomUUID()).cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(edited))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mockMvc.perform(put("/families/me/purchases/not-a-uuid").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(edited)).andExpect(status().isNotFound());
        mockMvc.perform(put("/families/me/purchases/" + id).contentType(MediaType.APPLICATION_JSON).content(edited))
                .andExpect(status().isForbidden());
    }

    @Test
    void deletesPurchaseKeepingCatalogAndIsolatesFamilies() throws Exception {
        UUID id = UUID.randomUUID();
        UUID foreign = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES (?, ?, ?, ?), (?, ?, ?, ?)",
                id, family, java.time.LocalDate.of(2026, 1, 1), store, foreign, otherFamily, java.time.LocalDate.of(2026, 1, 1), otherStore);
        jdbc.update("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity, unit_price)"
                + " VALUES (?, ?, ?, ?, 0, 'litro', 1, 1)", UUID.randomUUID(), family, id, product);
        mockMvc.perform(delete("/families/me/purchases/" + foreign).cookie(cookie())).andExpect(status().isNotFound());
        mockMvc.perform(delete("/families/me/purchases/" + id).cookie(cookie())).andExpect(status().isNoContent());
        mockMvc.perform(delete("/families/me/purchases/" + id).cookie(cookie())).andExpect(status().isNotFound());
        assertEquals(0, count("purchase"));
        assertEquals(0, count("purchase_item"));
        assertEquals(1, count("product"));
        assertEquals(1, count("store"));
        assertEquals(1, count("shopping_list_item"));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM purchase WHERE id = ?", Integer.class, foreign));
        mockMvc.perform(delete("/families/me/purchases/" + id)).andExpect(status().isForbidden());
    }

    private String body(UUID storeId, UUID productId) {
        return "{\"date\":\"2026-01-01\",\"storeId\":\"" + storeId + "\",\"items\":["
                + "{\"productId\":\"" + productId + "\",\"quantity\":\"1.500\",\"unitPrice\":\"0.00\"},"
                + "{\"productId\":\"" + productId + "\",\"quantity\":\"2\",\"unitPrice\":\"3.40\"}]}";
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(user));
    }

    private int count(String table) {
        return jdbc.queryForObject("SELECT count(*) FROM " + table + " WHERE family_id = ?", Integer.class, family);
    }
}
