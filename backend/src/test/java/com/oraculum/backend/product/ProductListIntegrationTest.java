package com.oraculum.backend.product;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class ProductListIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    private UUID user;
    private UUID family;
    private UUID otherFamily;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        family = UUID.randomUUID();
        otherFamily = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", user, user + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", family, "First", otherFamily, "Second");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", user, family);
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM product WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
    }

    @Test
    void returnsOnlyEveryProductOfCurrentFamilyIncludingDuplicates() throws Exception {
        for (String unit : new String[] {"unidade", "grama", "quilograma", "mililitro", "litro", "litro"}) {
            jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                    UUID.randomUUID(), family, "Tea", "beverages", unit);
        }
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                UUID.randomUUID(), otherFamily, "Secret", "other", "grama");
        mockMvc.perform(get("/families/me/products").cookie(cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6))
                .andExpect(jsonPath("$[?(@.name == 'Tea' && @.category == 'beverages' && @.unit == 'litro')]",
                        hasSize(2)))
                .andExpect(jsonPath("$[?(@.name == 'Secret')]").isEmpty());
    }

    @Test
    void distinguishesEmptyFromMissingFamilyAndRejectsOverrides() throws Exception {
        mockMvc.perform(get("/families/me/products").cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(get("/families/me/products").param("familyId", otherFamily.toString()).cookie(cookie()))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/families/me/products").param("userId", user.toString()).cookie(cookie()))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/families/me/products")).andExpect(status().isForbidden());
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        mockMvc.perform(get("/families/me/products").cookie(cookie()))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error").isString());
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(user));
    }
}
