package com.oraculum.backend.productphoto;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.oraculum.backend.auth.JwtService;
import com.oraculum.backend.family.FamilyRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Base dos testes de integração da Feature 041: duas famílias, Pixabay simulado e relógio controlável. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(FakePhotoSearchClient.Config.class)
@Tag("integration")
abstract class ProductPhotoIntegrationSupport {
    /** Relógio que só anda quando o teste manda. */
    static final class MutableClock extends Clock {
        private volatile Instant now = Instant.parse("2026-12-14T12:00:00Z");

        void advance(java.time.Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public java.time.ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    @Autowired JdbcTemplate jdbc;
    @Autowired MockMvc mockMvc;
    @Autowired JwtService jwtService;
    @Autowired ObjectMapper json;
    @Autowired FamilyRepository families;
    @Autowired ProductPhotoRepository repository;
    @Autowired FakePhotoSearchClient fake;
    UUID user;
    UUID family;
    UUID otherUser;
    UUID otherFamily;
    MutableClock clock;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        otherUser = UUID.randomUUID();
        family = UUID.randomUUID();
        otherFamily = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?), (?, ?)", user, user + "@example.test",
                otherUser, otherUser + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", family, "First", otherFamily, "Second");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?), (?, ?)", user, family, otherUser,
                otherFamily);
        jdbc.update("DELETE FROM photo_search_attempt");
        jdbc.update("DELETE FROM photo_search_cache");
        fake.reset();
        clock = new MutableClock();
    }

    @AfterEach
    void cleanUp() {
        for (UUID id : List.of(family, otherFamily)) {
            for (String table : List.of("purchase_item", "purchase", "shopping_list_item", "pantry_adjustment",
                    "receipt_description_mapping", "product", "store")) {
                jdbc.update("DELETE FROM " + table + " WHERE family_id = ?", id);
            }
        }
        jdbc.update("DELETE FROM user_family WHERE user_id IN (?, ?)", user, otherUser);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id IN (?, ?)", user, otherUser);
        jdbc.update("DELETE FROM photo_search_attempt");
        jdbc.update("DELETE FROM photo_search_cache");
    }

    ProductPhotoService service(int perMinuteLimit) {
        return new ProductPhotoService(families, repository, fake, perMinuteLimit, clock);
    }

    MockHttpServletRequestBuilder as(UUID who, MockHttpServletRequestBuilder request) {
        return request.cookie(new Cookie("jwt", jwtService.generateToken(who)));
    }

    /** Cria o produto pela API, como a tela faz. */
    UUID product(UUID who, String name) throws Exception {
        return product(who, name, "other");
    }

    UUID product(UUID who, String name, String category) throws Exception {
        String body = mockMvc.perform(as(who, post("/families/me/products")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\",\"category\":\"" + category + "\",\"unit\":\"unidade\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode node = json.readTree(body);
        return UUID.fromString(node.get("id").asText());
    }

    String photoStatus(UUID product) {
        return jdbc.queryForObject("SELECT status FROM product_photo WHERE product_id = ?", String.class, product);
    }

    String photoUrl(UUID product) {
        return jdbc.queryForObject("SELECT photo_url FROM product_photo WHERE product_id = ?", String.class, product);
    }

    /** A foto é servida pelo backend (Pixabay proíbe hotlink permanente). */
    static String localPrefix(UUID product) {
        return "/families/me/products/" + product + "/photo/image?v=";
    }

    int attempts() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM photo_search_attempt", Integer.class);
    }
}
