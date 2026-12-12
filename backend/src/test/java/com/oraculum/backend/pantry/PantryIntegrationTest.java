package com.oraculum.backend.pantry;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.reset;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
class PantryIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @SpyBean private PantryRepository pantry;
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
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)",
                product, family, "Milk", "dairy_eggs_deli", "litro", otherProduct, otherFamily, "Milk", "dairy_eggs_deli", "litro");
    }

    @AfterEach
    void cleanUp() {
        reset(pantry);
        jdbc.update("DELETE FROM pantry_entry WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM product WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
    }

    @Test
    void storesRepeatedEntriesAndReturnsExactFamilyTotalsAndHistory() throws Exception {
        for (String quantity : new String[] {"1.5", "2"}) {
            mockMvc.perform(post("/families/me/pantry/entries").cookie(cookie())
                            .contentType(MediaType.APPLICATION_JSON).content(body(product, quantity)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.id").isString())
                    .andExpect(jsonPath("$.product.id").value(product.toString()))
                    .andExpect(jsonPath("$.quantity").isString())
                    .andExpect(jsonPath("$.recordedAt").isString());
        }
        mockMvc.perform(get("/families/me/pantry").cookie(cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(product.toString()))
                .andExpect(jsonPath("$[0].name").value("Milk"))
                .andExpect(jsonPath("$[0].registeredTotal").value("3.500"))
                .andExpect(jsonPath("$[0].entries.length()").value(2))
                .andExpect(jsonPath("$[0].entries[0].id").isString())
                .andExpect(jsonPath("$[0].entries[1].id").isString());
        assertEquals(2, countEntries(family));
        assertEquals(0, countEntries(otherFamily));
    }

    @Test
    void rejectsInvalidPayloadAndUnavailableProductsWithoutWriting() throws Exception {
        String missing = mockMvc.perform(post("/families/me/pantry/entries").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body(UUID.randomUUID(), "1")))
                .andExpect(status().isBadRequest()).andReturn().getResponse().getContentAsString();
        String foreign = mockMvc.perform(post("/families/me/pantry/entries").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body(otherProduct, "1")))
                .andExpect(status().isBadRequest()).andReturn().getResponse().getContentAsString();
        assertEquals(missing, foreign);
        for (String invalid : new String[] {
            "{}", "null", "[]", "{\"productId\":\"" + product + "\",\"quantity\":1}",
            body(product, "0"), body(product, "1.0000"), body(product, "1000000"),
            body(product, "1e2"), body(product, "1").replace("}", ",\"familyId\":\"" + otherFamily + "\"}"),
            "{"
        }) {
            mockMvc.perform(post("/families/me/pantry/entries").cookie(cookie())
                            .contentType(MediaType.APPLICATION_JSON).content(invalid))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        }
        mockMvc.perform(get("/families/me/pantry")).andExpect(status().isForbidden());
        mockMvc.perform(get("/families/me/pantry").cookie(cookie()).param("familyId", otherFamily.toString()))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/families/me/pantry/entries").cookie(cookie()).param("familyId", otherFamily.toString())
                        .contentType(MediaType.APPLICATION_JSON).content(body(product, "1")))
                .andExpect(status().isBadRequest());
        assertEquals(0, countEntries(family));
    }

    @Test
    void requiresFamilyAndNeverListsAnotherFamiliesEntries() throws Exception {
        jdbc.update("INSERT INTO pantry_entry (id, family_id, product_id, quantity) VALUES (?, ?, ?, ?::numeric)",
                UUID.randomUUID(), otherFamily, otherProduct, "4.000");
        mockMvc.perform(get("/families/me/pantry").cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        mockMvc.perform(get("/families/me/pantry").cookie(cookie())).andExpect(status().isConflict());
        mockMvc.perform(post("/families/me/pantry/entries").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body(product, "1")))
                .andExpect(status().isConflict());
        assertEquals(0, countEntries(family));
    }

    @Test
    void rollsBackAnEntryWhenPersistenceFailsAfterInsert() {
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("failure after insert");
        }).when(pantry).createEntry(any(), any(), any(), any());
        assertThrows(ServletException.class, () -> mockMvc.perform(post("/families/me/pantry/entries").cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON).content(body(product, "1"))));
        assertEquals(0, countEntries(family));
    }

    private String body(UUID productId, String quantity) {
        return "{\"productId\":\"" + productId + "\",\"quantity\":\"" + quantity + "\"}";
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(user));
    }

    private int countEntries(UUID familyId) {
        return jdbc.queryForObject("SELECT count(*) FROM pantry_entry WHERE family_id = ?", Integer.class, familyId);
    }
}
