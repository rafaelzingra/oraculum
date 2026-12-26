package com.oraculum.backend.shoppinglist;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import com.jayway.jsonpath.JsonPath;
import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class ShoppingListGenerationIntegrationTest {
    private static final String BASE = "/families/me/shopping-list";
    private static final String CYCLE = "X-Shopping-Cycle";
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    private UUID user;
    private UUID family;
    private UUID store;
    private UUID fixedProduct;
    private UUID plainProduct;
    private UUID fixedItem;
    private UUID plainItem;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        family = UUID.randomUUID();
        store = UUID.randomUUID();
        fixedProduct = UUID.randomUUID();
        plainProduct = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", user, user + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?)", family, "First");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", user, family);
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?)", store, family, "Market");
        insertProduct(fixedProduct, "Rice");
        insertProduct(plainProduct, "Milk");
        fixedItem = insertItem(fixedProduct, "necessary", true);
        plainItem = insertItem(plainProduct, "necessary", false);
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM purchase_item WHERE family_id = ?", family);
        jdbc.update("DELETE FROM purchase WHERE family_id = ?", family);
        jdbc.update("DELETE FROM shopping_list_cycle WHERE family_id = ?", family);
        jdbc.update("DELETE FROM shopping_list_item WHERE family_id = ?", family);
        jdbc.update("DELETE FROM product WHERE family_id = ?", family);
        jdbc.update("DELETE FROM store WHERE family_id = ?", family);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("DELETE FROM family WHERE id = ?", family);
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
    }

    @Test
    void listReturnsZeroWithoutCycleAndChangesAfterFinish() throws Exception {
        assertEquals("0", cycleHeader());
        finish();
        String first = cycleHeader();
        assertTrue(Long.parseLong(first) > 0);
        Thread.sleep(5);
        finish();
        assertTrue(Long.parseLong(cycleHeader()) > Long.parseLong(first));
    }

    @Test
    void staleCycleIsRejectedWithoutChangingTheItem() throws Exception {
        finish();
        mockMvc.perform(statusPatch(fixedItem, "completed", "0"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"))
                .andExpect(jsonPath("$.error").isNotEmpty());
        assertEquals("necessary", statusOf(fixedItem));
        mockMvc.perform(statusPatch(fixedItem, "completed", "not-a-number")).andExpect(status().isBadRequest());
        assertEquals("necessary", statusOf(fixedItem));
    }

    @Test
    void currentOrMissingCycleBehavesAsBefore() throws Exception {
        mockMvc.perform(statusPatch(plainItem, "completed", "0")).andExpect(status().isOk());
        assertEquals("completed", statusOf(plainItem));
        mockMvc.perform(statusPatch(plainItem, "necessary", null)).andExpect(status().isOk());
        finish();
        mockMvc.perform(statusPatch(fixedItem, "completed", cycleHeader())).andExpect(status().isOk());
        assertEquals("completed", statusOf(fixedItem));
        mockMvc.perform(statusPatch(UUID.randomUUID(), "completed", null)).andExpect(status().isConflict());
    }

    @Test
    void finishRegisteringAPurchaseAndStalePatchNeverMarkTheFixedItemOfTheNewList() throws Exception {
        for (int round = 0; round < 8; round++) {
            boolean viaPurchase = round % 2 == 1;
            String cycle = cycleHeader();
            jdbc.update("UPDATE shopping_list_item SET status = 'necessary' WHERE id = ?", fixedItem);
            race(viaPurchase ? this::purchase : this::finish, () -> mockMvc.perform(statusPatch(fixedItem, "completed", cycle)));
            assertEquals("necessary", statusOf(fixedItem), "round " + round);
        }
    }

    @Test
    void firstFinishWithoutCycleRowAlsoBlocksStalePatch() throws Exception {
        for (int round = 0; round < 5; round++) {
            jdbc.update("DELETE FROM shopping_list_cycle WHERE family_id = ?", family);
            jdbc.update("UPDATE shopping_list_item SET status = 'necessary' WHERE id = ?", fixedItem);
            race(this::finish, () -> mockMvc.perform(statusPatch(fixedItem, "completed", "0")));
            assertEquals("necessary", statusOf(fixedItem), "round " + round);
        }
    }

    @Test
    void listAndHeaderAlwaysDescribeTheSameState() throws Exception {
        String before = cycleHeader();
        var executor = Executors.newFixedThreadPool(2);
        var start = new CountDownLatch(1);
        try {
            Future<?> finisher = executor.submit(() -> {
                start.await();
                finish();
                return null;
            });
            Future<List<String>> reader = executor.submit(() -> {
                start.await();
                List<String> seen = new ArrayList<>();
                for (int i = 0; i < 40; i++) {
                    var result = mockMvc.perform(get(BASE).cookie(cookie())).andReturn().getResponse();
                    int size = JsonPath.read(result.getContentAsString(), "$.length()");
                    seen.add(result.getHeader(CYCLE) + ":" + size);
                }
                return seen;
            });
            start.countDown();
            finisher.get(20, TimeUnit.SECONDS);
            for (String entry : reader.get(30, TimeUnit.SECONDS)) {
                String[] parts = entry.split(":");
                assertEquals(parts[0].equals(before) ? "2" : "1", parts[1], entry);
            }
        } finally {
            executor.shutdownNow();
        }
    }

    private void race(ThrowingRunnable first, ThrowingRunnable second) throws Exception {
        var executor = Executors.newFixedThreadPool(2);
        var ready = new CountDownLatch(2);
        var start = new CountDownLatch(1);
        try {
            Future<?> a = executor.submit(() -> {
                ready.countDown();
                start.await();
                first.run();
                return null;
            });
            Future<?> b = executor.submit(() -> {
                ready.countDown();
                start.await();
                second.run();
                return null;
            });
            ready.await(5, TimeUnit.SECONDS);
            start.countDown();
            a.get(20, TimeUnit.SECONDS);
            b.get(20, TimeUnit.SECONDS);
        } finally {
            executor.shutdownNow();
        }
    }

    private interface ThrowingRunnable {
        void run() throws Exception;
    }

    private String cycleHeader() throws Exception {
        return mockMvc.perform(get(BASE).cookie(cookie())).andExpect(status().isOk())
                .andExpect(header().exists(CYCLE)).andReturn().getResponse().getHeader(CYCLE);
    }

    private void finish() throws Exception {
        mockMvc.perform(post(BASE + "/finish").cookie(cookie())).andExpect(status().isOk());
    }

    private void purchase() throws Exception {
        mockMvc.perform(post("/families/me/purchases").cookie(cookie()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"date\":\"2026-01-01\",\"storeId\":\"" + store + "\",\"items\":[{\"productId\":\""
                        + plainProduct + "\",\"quantity\":\"1\",\"unitPrice\":\"2.00\"}]}"))
                .andExpect(status().isCreated());
    }

    private org.springframework.test.web.servlet.RequestBuilder statusPatch(UUID item, String value, String cycle) {
        var request = patch(BASE + "/items/" + item + "/status").cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"" + value + "\"}");
        return cycle == null ? request : request.header(CYCLE, cycle);
    }

    private UUID insertItem(UUID productId, String status, boolean fixed) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO shopping_list_item (id, family_id, product_id, status, fixed) VALUES (?, ?, ?, ?, ?)",
                id, family, productId, status, fixed);
        return id;
    }

    private void insertProduct(UUID id, String name) {
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                id, family, name, "pantry_staples", "quilograma");
    }

    private String statusOf(UUID id) {
        return jdbc.queryForObject("SELECT status FROM shopping_list_item WHERE id = ?", String.class, id);
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(user));
    }
}
