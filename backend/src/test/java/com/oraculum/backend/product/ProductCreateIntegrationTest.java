package com.oraculum.backend.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.reset;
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
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class ProductCreateIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @MockitoSpyBean private ProductRepository products;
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
        reset(products);
        jdbc.update("DELETE FROM product WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
    }

    @Test
    void commitsDistinctProductsForAuthenticatedFamily() throws Exception {
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/families/me/products").cookie(cookie())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"name\":\"  Milk  \",\"category\":\"dairy_eggs_deli\",\"unit\":\"litro\"}"))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.id").isString())
                    .andExpect(jsonPath("$.name").value("Milk"))
                    .andExpect(jsonPath("$.category").value("dairy_eggs_deli"))
                    .andExpect(jsonPath("$.unit").value("litro"));
        }
        assertEquals(2, countProducts());
        assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM product WHERE family_id = ?", Integer.class, otherFamily));
        assertEquals(2, jdbc.queryForObject(
                "SELECT count(DISTINCT id) FROM product WHERE family_id = ?", Integer.class, family));
    }

    @Test
    void rejectsInvalidPayloadAndOwnershipOverridesWithoutWriting() throws Exception {
        String[] invalid = {
            "{}", "null", "[]", "{\"name\":7,\"category\":\"dairy_eggs_deli\",\"unit\":\"grama\"}",
            "{\"name\":\"Milk\",\"category\":\"dairy_eggs_deli\",\"unit\":\"pacote\"}",
            "{\"name\":\"Milk\",\"category\":\"Dairy\",\"unit\":\"litro\"}",
            "{\"name\":\"Milk\",\"category\":\"Dairy, Eggs & Deli\",\"unit\":\"litro\"}",
            "{\"name\":\"Milk\",\"category\":\" dairy_eggs_deli \",\"unit\":\"litro\"}",
            "{\"name\":\"Milk\",\"category\":\"dairy_eggs_deli\",\"unit\":\"grama\",\"familyId\":\"" + otherFamily + "\"}",
            "{\"name\":\"Milk\",\"category\":\"dairy_eggs_deli\",\"unit\":\"grama\",\"userId\":\"" + user + "\"}",
            "{\"name\":"
        };
        for (String body : invalid) {
            mockMvc.perform(post("/families/me/products").cookie(cookie())
                            .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"))
                    .andExpect(jsonPath("$.error").isString());
        }
        mockMvc.perform(post("/families/me/products").param("familyId", otherFamily.toString()).cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Milk\",\"category\":\"dairy_eggs_deli\",\"unit\":\"grama\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        assertEquals(0, countProducts());
    }

    @Test
    void requiresAuthenticationAndFamily() throws Exception {
        String body = "{\"name\":\"Milk\",\"category\":\"dairy_eggs_deli\",\"unit\":\"grama\"}";
        mockMvc.perform(post("/families/me/products").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        mockMvc.perform(post("/families/me/products").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        assertEquals(0, countProducts());
    }

    @Test
    void rollsBackWhenFailureOccursAfterInsert() {
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("failure after insert");
        }).when(products).create(any(), anyString(), anyString(), anyString());
        assertThrows(ServletException.class, () -> mockMvc.perform(post("/families/me/products").cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Milk\",\"category\":\"dairy_eggs_deli\",\"unit\":\"grama\"}")));
        assertEquals(0, countProducts());
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(user));
    }

    private int countProducts() {
        return jdbc.queryForObject("SELECT count(*) FROM product WHERE family_id = ?", Integer.class, family);
    }
}
