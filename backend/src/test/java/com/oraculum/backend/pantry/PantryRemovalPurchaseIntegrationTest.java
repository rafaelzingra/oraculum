package com.oraculum.backend.pantry;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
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

/** Compras criadas pela API (manual e por cupom) e a visibilidade da despensa (Feature 040). */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class PantryRemovalPurchaseIntegrationTest {
    private static final String KEY = "35261212345678000195650010000001231123456784";

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private JdbcTemplate jdbc;
    private UUID user;
    private UUID family;
    private UUID store;
    private UUID product;
    private LocalDate today;

    @BeforeEach
    void setUp() {
        today = LocalDate.now(PantryService.ZONE);
        user = UUID.randomUUID();
        family = UUID.randomUUID();
        store = UUID.randomUUID();
        product = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", user, user + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?)", family, "First");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", user, family);
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?)", store, family, "Market");
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, 'Rice', 'other', 'unidade')",
                product, family);
    }

    @AfterEach
    void cleanUp() {
        for (String table : java.util.List.of("pantry_removal", "purchase_item", "purchase", "product", "store")) {
            jdbc.update("DELETE FROM " + table + " WHERE family_id = ?", family);
        }
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("DELETE FROM family WHERE id = ?", family);
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
    }

    @Test
    void manualAndReceiptPurchasesFillCreatedAtAndEditingKeepsIt() throws Exception {
        String manual = create(today.minusDays(3), null);
        String receipt = create(today.minusDays(2), KEY);
        for (String id : new String[] {manual, receipt}) {
            assertEquals(1, count("SELECT count(*) FROM purchase WHERE id = ?::uuid AND created_at IS NOT NULL"
                    + " AND created_at > CURRENT_TIMESTAMP - INTERVAL '1 minute'", id));
        }
        jdbc.update("UPDATE purchase SET created_at = ?::timestamptz WHERE id = ?::uuid", "2020-01-01T00:00:00Z", manual);
        mockMvc.perform(as(put("/families/me/purchases/" + manual)).contentType(MediaType.APPLICATION_JSON)
                .content(body(today.minusDays(10), null))).andExpect(status().isOk());
        assertEquals(1, count("SELECT count(*) FROM purchase WHERE id = ?::uuid AND created_at = '2020-01-01T00:00:00Z'",
                manual));
    }

    @Test
    void oldReceiptConfirmedAfterTheRemovalBringsTheProductBack() throws Exception {
        create(today.minusDays(5), null);
        mockMvc.perform(as(put("/families/me/pantry/products/" + product + "/removal"))).andExpect(status().isNoContent());
        mockMvc.perform(as(get("/families/me/pantry"))).andExpect(jsonPath("$.length()").value(0));
        create(today.minusDays(200), KEY);
        mockMvc.perform(as(get("/families/me/pantry"))).andExpect(jsonPath("$.length()").value(1));
    }

    private String create(LocalDate date, String accessKey) throws Exception {
        String response = mockMvc.perform(as(post("/families/me/purchases")).contentType(MediaType.APPLICATION_JSON)
                .content(body(date, accessKey))).andExpect(status().isCreated()).andReturn().getResponse()
                .getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(response, "$.id");
    }

    private String body(LocalDate date, String accessKey) {
        return "{\"date\":\"" + date + "\",\"storeId\":\"" + store + "\""
                + (accessKey == null ? "" : ",\"accessKey\":\"" + accessKey + "\"")
                + ",\"items\":[{\"productId\":\"" + product + "\",\"quantity\":\"1\",\"unitPrice\":\"5.00\""
                + (accessKey == null ? "" : ",\"receiptDescription\":\"ARROZ 5KG\"") + "}]}";
    }

    private MockHttpServletRequestBuilder as(MockHttpServletRequestBuilder request) {
        return request.cookie(new Cookie("jwt", jwtService.generateToken(user)));
    }

    private int count(String sql, Object... args) {
        return jdbc.queryForObject(sql, Integer.class, args);
    }
}
