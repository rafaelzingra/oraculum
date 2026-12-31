package com.oraculum.backend.purchase;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.reset;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class PurchaseIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @MockitoSpyBean private PurchaseRepository purchases;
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
        assertEquals(0, count("shopping_list_item"));
    }

    @Test
    void associatesTheReceiptGtinInTheSameTransactionAndRepointsIt() throws Exception {
        String milk = "\"productId\":\"" + product + "\"";
        created("{\"date\":\"2026-01-01\",\"storeId\":\"" + store + "\",\"newProducts\":[{\"key\":\"n1\","
                + "\"name\":\"Rice\",\"category\":\"pantry_staples\",\"unit\":\"unidade\"}],\"items\":["
                + "{" + milk + ",\"quantity\":\"1\",\"unitPrice\":\"1\",\"receiptGtin\":\"7890000000017\"},"
                + "{\"newProductKey\":\"n1\",\"quantity\":\"1\",\"unitPrice\":\"1\",\"receiptGtin\":\"7890000000031\"},"
                + "{\"newProductKey\":\"n1\",\"quantity\":\"1\",\"unitPrice\":\"1\",\"receiptGtin\":\"07890000000017\"}]}");
        assertEquals(2, count("receipt_gtin_mapping"));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM receipt_gtin_mapping m JOIN product p ON p.id = m.product_id"
                + " WHERE m.family_id = ? AND m.gtin = '07890000000017' AND p.name = 'Rice'", Integer.class, family));

        created("{\"date\":\"2026-01-02\",\"storeId\":\"" + store + "\",\"items\":["
                + "{" + milk + ",\"quantity\":\"1\",\"unitPrice\":\"1\",\"receiptGtin\":\"7890000000017\"}]}");
        assertEquals(2, count("receipt_gtin_mapping"));
        assertEquals(product, jdbc.queryForObject("SELECT product_id FROM receipt_gtin_mapping WHERE family_id = ?"
                + " AND gtin = '07890000000017'", UUID.class, family));
        assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM receipt_gtin_mapping WHERE family_id = ?",
                Integer.class, otherFamily));
    }

    @Test
    void refusesAnInvalidReceiptGtinWithoutWritingAnything() throws Exception {
        for (String gtin : new String[] {"\"7890000000018\"", "\"2000000000022\"", "\"ABC\"", "\"\"", "123", "null"}) {
            mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"date\":\"2026-01-01\",\"storeId\":\"" + store + "\",\"items\":[{\"productId\":\""
                                    + product + "\",\"quantity\":\"1\",\"unitPrice\":\"1\",\"receiptGtin\":" + gtin + "}]}"))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("Dados de compra inválidos."));
        }
        assertEquals(0, count("purchase"));
        assertEquals(0, count("receipt_gtin_mapping"));
    }

    @Test
    void refusesRepeatedProductNamesInTheReceiptConfirmationOnly() throws Exception {
        String items = "\"items\":[{\"newProductKey\":\"n1\",\"quantity\":\"1\",\"unitPrice\":\"1\"}]";
        String[] names = {"milk", "  MILK ", "Mílk"};
        for (String name : names) {
            mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"date\":\"2026-01-01\",\"storeId\":\"" + store + "\",\"newProducts\":[{\"key\":\"n1\","
                                    + "\"name\":\"" + name + "\",\"category\":\"other\",\"unit\":\"litro\"}]," + items + "}"))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("Já existe um produto com este nome."));
        }
        mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"2026-01-01\",\"storeId\":\"" + store + "\",\"newProducts\":["
                                + "{\"key\":\"n1\",\"name\":\"Bread\",\"category\":\"other\",\"unit\":\"litro\"},"
                                + "{\"key\":\"n2\",\"name\":\"bread \",\"category\":\"other\",\"unit\":\"litro\"}],"
                                + "\"items\":[{\"newProductKey\":\"n1\",\"quantity\":\"1\",\"unitPrice\":\"1\"},"
                                + "{\"newProductKey\":\"n2\",\"quantity\":\"1\",\"unitPrice\":\"1\"}]}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("Já existe um produto com este nome."));
        assertEquals(0, count("purchase"));
        assertEquals(1, count("product"));
        mockMvc.perform(post("/families/me/products").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Milk\",\"category\":\"other\",\"unit\":\"litro\"}"))
                .andExpect(status().isCreated());
        assertEquals(2, count("product"));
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

    private static final String KEY = "35261212345678000195650010000001231123456784";

    private String withTotal(String total) {
        return body(store, product).replace("\"date\"", "\"accessKey\":\"" + KEY + "\"," + total + "\"date\"");
    }

    @Test
    void storesTheReceiptTotalAndDerivesTotalAndUndetailed() throws Exception {
        mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content(withTotal("\"receiptTotal\":\"10.00\",")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.total").value("10.00"))
                .andExpect(jsonPath("$.receiptTotal").value("10.00")).andExpect(jsonPath("$.undetailed").value("3.20"));
        mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(store, product)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.total").value("6.80"))
                .andExpect(jsonPath("$.receiptTotal").isEmpty()).andExpect(jsonPath("$.undetailed").value("0.00"));
        mockMvc.perform(get("/families/me/purchases").cookie(cookie())).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.receiptTotal == \"10.00\")].undetailed").value("3.20"));
        mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content(withTotal("\"receiptTotal\":\"5.00\",").replace(KEY, "35" + "0".repeat(42))))
                .andExpect(status().isBadRequest());
        for (String invalid : new String[] {"-1.00", "100000000.00", "1.234", "abc", ""}) {
            mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                            .content(withTotal("\"receiptTotal\":\"" + invalid + "\",")))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        }
        mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(store, product).replace("\"date\"", "\"receiptTotal\":\"5.00\",\"date\"")))
                .andExpect(status().isBadRequest());
        assertEquals(2, count("purchase"));
    }

    @Test
    void editKeepsTheReceiptTotalAndRecalculatesUndetailed() throws Exception {
        String id = created(withTotal("\"receiptTotal\":\"10.00\","));
        String edited = "{\"date\":\"2026-02-02\",\"storeId\":\"" + store + "\",\"items\":["
                + "{\"productId\":\"" + product + "\",\"quantity\":\"2\",\"unitPrice\":\"3.10\"}]}";
        mockMvc.perform(put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content(edited))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value("10.00"))
                .andExpect(jsonPath("$.receiptTotal").value("10.00")).andExpect(jsonPath("$.undetailed").value("3.80"));
        assertEquals("10.00", jdbc.queryForObject("SELECT receipt_total::text FROM purchase WHERE id = ?::uuid",
                String.class, id));
    }

    private UUID legacy(String date) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id, access_key) VALUES (?, ?, ?, ?, ?)",
                id, family, java.time.LocalDate.parse(date), store, KEY);
        jdbc.update("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity, unit_price)"
                + " VALUES (?, ?, ?, ?, 0, 'unidade', 1, 1)", UUID.randomUUID(), family, id, product);
        return id;
    }

    private org.springframework.test.web.servlet.ResultActions complete(String key, String total) throws Exception {
        return mockMvc.perform(put("/families/me/purchases/by-access-key/" + key + "/receipt-total").cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON).content("{\"receiptTotal\":\"" + total + "\"}"));
    }

    @Test
    void completesTheOldestPurchaseWithoutTotalAndNeverOverwrites() throws Exception {
        UUID newer = legacy("2026-02-01");
        UUID older = legacy("2026-01-01");
        complete(KEY, "5.00").andExpect(status().isOk()).andExpect(jsonPath("$.id").value(older.toString()))
                .andExpect(jsonPath("$.total").value("5.00")).andExpect(jsonPath("$.undetailed").value("4.00"));
        assertEquals(null, jdbc.queryForObject("SELECT receipt_total FROM purchase WHERE id = ?", java.math.BigDecimal.class, newer));
        complete(KEY, "7.00").andExpect(status().isOk()).andExpect(jsonPath("$.id").value(newer.toString()));
        complete(KEY, "9.00").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        assertEquals("5.00", jdbc.queryForObject("SELECT receipt_total::text FROM purchase WHERE id = ?", String.class, older));
        assertEquals(2, count("purchase"));
    }

    @Test
    void completingRefusesInvalidInputAndOtherFamiliesKeys() throws Exception {
        legacy("2026-01-01");
        complete("35" + "0".repeat(42), "5.00").andExpect(status().isBadRequest());
        complete("abc", "5.00").andExpect(status().isBadRequest());
        complete(KEY, "-1").andExpect(status().isBadRequest());
        complete(KEY, "1.234").andExpect(status().isBadRequest());
        mockMvc.perform(put("/families/me/purchases/by-access-key/" + KEY + "/receipt-total").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"receiptTotal\":\"5.00\",\"x\":\"1\"}"))
                .andExpect(status().isBadRequest());
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id, access_key) VALUES (?, ?, ?, ?, ?)",
                UUID.randomUUID(), otherFamily, java.time.LocalDate.of(2026, 1, 1), otherStore, KEY);
        jdbc.update("DELETE FROM purchase_item WHERE family_id = ?", family);
        jdbc.update("DELETE FROM purchase WHERE family_id = ?", family);
        complete(KEY, "5.00").andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM purchase WHERE receipt_total IS NOT NULL", Integer.class));
        mockMvc.perform(put("/families/me/purchases/by-access-key/" + KEY + "/receipt-total")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"receiptTotal\":\"5.00\"}"))
                .andExpect(status().isForbidden());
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
                + " VALUES (?, ?, ?, ?, 0, 'unidade', 1, 1)", UUID.randomUUID(), family, id, product);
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

    @Test
    void editReplacesItemsInBlockAndRefusesOtherMethods() throws Exception {
        UUID rice = UUID.randomUUID();
        UUID market = UUID.randomUUID();
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                rice, family, "Rice", "pantry_staples", "quilograma");
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?)", market, family, "Other market");
        String id = created(body(store, product));
        String edited = "{\"date\":\"2026-01-09\",\"storeId\":\"" + market + "\",\"items\":["
                + "{\"productId\":\"" + rice + "\",\"quantity\":\"0.333\",\"unitPrice\":\"1.01\"},"
                + "{\"productId\":\"" + product + "\",\"quantity\":\"1\",\"unitPrice\":\"2.00\"},"
                + "{\"productId\":\"" + rice + "\",\"quantity\":\"1\",\"unitPrice\":\"0.10\"}]}";
        mockMvc.perform(put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content(edited))
                .andExpect(status().isOk()).andExpect(jsonPath("$.store.id").value(market.toString()))
                .andExpect(jsonPath("$.store.name").value("Other market"))
                .andExpect(jsonPath("$.items[0].product.id").value(rice.toString()))
                .andExpect(jsonPath("$.items[0].product.unit").value("quilograma"))
                .andExpect(jsonPath("$.items[0].quantity").value("0.333"))
                .andExpect(jsonPath("$.itemCount").value(3)).andExpect(jsonPath("$.total").value("2.44"));
        mockMvc.perform(get("/families/me/purchases").cookie(cookie()))
                .andExpect(jsonPath("$[0].id").value(id)).andExpect(jsonPath("$[0].date").value("2026-01-09"))
                .andExpect(jsonPath("$[0].items.length()").value(3)).andExpect(jsonPath("$[0].total").value("2.44"));
        assertEquals(3, count("purchase_item"));

        String single = edited.replace("{\"productId\":\"" + rice + "\",\"quantity\":\"0.333\",\"unitPrice\":\"1.01\"},", "")
                .replace(",{\"productId\":\"" + rice + "\",\"quantity\":\"1\",\"unitPrice\":\"0.10\"}", "");
        mockMvc.perform(put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                .content(single)).andExpect(status().isOk()).andExpect(jsonPath("$.itemCount").value(1));
        assertEquals(1, count("purchase_item"));

        for (String invalid : new String[] {
            single.replace("2026-01-09", "2026-02-30"),
            single.replace("\"2.00\"", "\"2.001\""),
            single.replace("\"1\"", "\"0\""),
            "{\"date\":\"2026-01-09\",\"storeId\":\"" + market + "\",\"items\":[]}",
            single.replace("\"date\":", "\"accessKey\":\"" + "3".repeat(44) + "\",\"date\":"),
            single.replace("\"quantity\":", "\"receiptDescription\":\"MILK\",\"quantity\":"),
            single.replace("\"storeId\":\"" + market + "\"", "\"newStore\":{\"name\":\"New\"}")}) {
            mockMvc.perform(put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                    .content(invalid)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        }
        mockMvc.perform(put("/families/me/purchases/" + id).cookie(cookie()).param("familyId", otherFamily.toString())
                .contentType(MediaType.APPLICATION_JSON).content(single)).andExpect(status().isBadRequest());
        mockMvc.perform(delete("/families/me/purchases/" + id).cookie(cookie()).param("familyId", otherFamily.toString()))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/families/me/purchases/" + id).cookie(cookie())).andExpect(status().isForbidden());
        mockMvc.perform(patch("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                .content(single)).andExpect(status().isForbidden());
        mockMvc.perform(post("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                .content(single)).andExpect(status().isForbidden());
        assertEquals(1, count("purchase_item"));
        assertEquals("2026-01-09", jdbc.queryForObject("SELECT purchase_date::text FROM purchase WHERE id = ?::uuid",
                String.class, id));
    }

    @Test
    void editAndDeleteOfAnotherFamiliesPurchaseLookLikeMissing() throws Exception {
        UUID foreign = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES (?, ?, ?, ?)",
                foreign, otherFamily, java.time.LocalDate.of(2026, 1, 1), otherStore);
        jdbc.update("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity, unit_price)"
                + " VALUES (?, ?, ?, ?, 0, 'litro', 1, 1)", UUID.randomUUID(), otherFamily, foreign, otherProduct);
        String edit = body(store, product);
        String missing = mockMvc.perform(put("/families/me/purchases/" + UUID.randomUUID()).cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(edit))
                .andExpect(status().isNotFound()).andReturn().getResponse().getContentAsString();
        String other = mockMvc.perform(put("/families/me/purchases/" + foreign).cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(edit))
                .andExpect(status().isNotFound()).andReturn().getResponse().getContentAsString();
        String deleted = mockMvc.perform(delete("/families/me/purchases/" + foreign).cookie(cookie()))
                .andExpect(status().isNotFound()).andReturn().getResponse().getContentAsString();
        String invalidId = mockMvc.perform(delete("/families/me/purchases/not-a-uuid").cookie(cookie()))
                .andExpect(status().isNotFound()).andReturn().getResponse().getContentAsString();
        assertEquals(missing, other);
        assertEquals(missing, deleted);
        assertEquals(missing, invalidId);
        assertEquals("2026-01-01", jdbc.queryForObject("SELECT purchase_date::text FROM purchase WHERE id = ?",
                String.class, foreign));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM purchase_item WHERE purchase_id = ?", Integer.class, foreign));
    }

    @Test
    void failedEditLeavesThePurchaseAsItWas() throws Exception {
        String id = created(body(store, product));
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("failure after item insert");
        }).when(purchases).insertItem(any());
        assertThrows(ServletException.class, () -> mockMvc.perform(put("/families/me/purchases/" + id).cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON).content(body(store, product).replace("2026-01-01", "2026-05-05"))));
        assertEquals(2, count("purchase_item"));
        assertEquals("2026-01-01", jdbc.queryForObject("SELECT purchase_date::text FROM purchase WHERE id = ?::uuid",
                String.class, id));
    }

    @Test
    void concurrentEditsDoNotMixItems() throws Exception {
        String id = created(body(store, product));
        String first = body(store, product).replace("\"1.500\"", "\"7\"");
        String second = "{\"date\":\"2026-01-01\",\"storeId\":\"" + store + "\",\"items\":["
                + "{\"productId\":\"" + product + "\",\"quantity\":\"9\",\"unitPrice\":\"1.00\"}]}";
        int[] statuses = race(put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                .content(first), put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                .content(second));
        assertEquals(200, statuses[0]);
        assertEquals(200, statuses[1]);
        assertEquals(1, count("purchase_item"));
        assertEquals("9.000", jdbc.queryForObject("SELECT quantity::text FROM purchase_item WHERE purchase_id = ?::uuid",
                String.class, id));
    }

    @Test
    void deleteWaitingForAnEditRemovesTheEditedPurchase() throws Exception {
        String id = created(body(store, product));
        int[] statuses = race(put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                .content(body(store, product).replace("2026-01-01", "2026-04-04")),
                delete("/families/me/purchases/" + id).cookie(cookie()));
        assertEquals(200, statuses[0]);
        assertEquals(204, statuses[1]);
        assertEquals(0, count("purchase"));
        assertEquals(0, count("purchase_item"));
    }

    @Test
    void editWaitingForADeleteFindsThePurchaseMissing() throws Exception {
        String id = created(body(store, product));
        int[] statuses = race(delete("/families/me/purchases/" + id).cookie(cookie()),
                put("/families/me/purchases/" + id).cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(store, product)));
        assertEquals(204, statuses[0]);
        assertEquals(404, statuses[1]);
        assertEquals(0, count("purchase"));
        assertEquals(0, count("purchase_item"));
    }

    /**
     * Roda {@code first} e, enquanto ele segura o bloqueio da compra, dispara {@code second}, que espera o bloqueio.
     * Devolve os status das duas respostas.
     */
    private int[] race(MockHttpServletRequestBuilder first, MockHttpServletRequestBuilder second) throws Exception {
        CountDownLatch locked = new CountDownLatch(1);
        CountDownLatch secondStarted = new CountDownLatch(1);
        doAnswer(invocation -> {
            Object result = invocation.callRealMethod();
            // Só o primeiro pedido passa por aqui antes de o segundo ser disparado.
            if (locked.getCount() == 1) {
                locked.countDown();
                secondStarted.await(5, TimeUnit.SECONDS);
                // Dá tempo para o segundo pedido chegar ao SELECT ... FOR UPDATE e ficar esperando.
                Thread.sleep(500);
            }
            return result;
        }).when(purchases).lockPurchase(any(), any());
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Integer> a = executor.submit(() -> mockMvc.perform(first).andReturn().getResponse().getStatus());
            assertEquals(true, locked.await(10, TimeUnit.SECONDS));
            Future<Integer> b = executor.submit(() -> mockMvc.perform(second).andReturn().getResponse().getStatus());
            secondStarted.countDown();
            return new int[] {a.get(20, TimeUnit.SECONDS), b.get(20, TimeUnit.SECONDS)};
        } finally {
            executor.shutdownNow();
        }
    }

    private String created(String body) throws Exception {
        String response = mockMvc.perform(post("/families/me/purchases").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(response, "$.id");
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
