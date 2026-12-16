package com.oraculum.backend.productphoto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

/** Feature 041, T002 (SC-001): todo produto novo nasce com a linha pendente e sem nenhuma busca. */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class ProductPhotoCreateIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    private UUID user;
    private UUID family;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        family = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", user, user + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?)", family, "First");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", user, family);
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM product WHERE family_id = ?", family);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("DELETE FROM family WHERE id = ?", family);
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
    }

    @Test
    void createdProductGetsAPendingRowWithoutAnyOpenFoodFactsAttempt() throws Exception {
        int before = jdbc.queryForObject("SELECT COUNT(*) FROM photo_search_attempt", Integer.class);

        mockMvc.perform(post("/families/me/products").cookie(new Cookie("jwt", jwtService.generateToken(user)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Rice\",\"category\":\"pantry_staples\",\"unit\":\"quilograma\"}"))
                .andExpect(status().isCreated());

        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM product_photo WHERE family_id = ?"
                + " AND status = 'PENDING' AND photo_url IS NULL", Integer.class, family));
        assertEquals(before, jdbc.queryForObject("SELECT COUNT(*) FROM photo_search_attempt", Integer.class));
    }
}
