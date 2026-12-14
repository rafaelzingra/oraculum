package com.oraculum.backend.store;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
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
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class StoreIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @MockitoSpyBean private StoreRepository stores;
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
        reset(stores);
        jdbc.update("DELETE FROM store WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id = ?", user);
    }

    @Test
    void storesDuplicatesAndReturnsOnlyCurrentFamily() throws Exception {
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?)", UUID.randomUUID(), otherFamily, "Secret");
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/families/me/stores").cookie(cookie())
                            .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"  Market  \"}"))
                    .andExpect(status().isCreated()).andExpect(jsonPath("$.id").isString())
                    .andExpect(jsonPath("$.name").value("Market"));
        }
        mockMvc.perform(get("/families/me/stores").cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[?(@.name == 'Secret')]").isEmpty());
        assertEquals(2, jdbc.queryForObject("SELECT count(DISTINCT id) FROM store WHERE family_id = ?",
                Integer.class, family));
    }

    @Test
    void rejectsInvalidInputOverridesAndMissingAuthenticationOrFamily() throws Exception {
        mockMvc.perform(get("/families/me/stores").cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        String[] invalid = {"{}", "null", "[]", "{\"name\":7}", "{\"name\":\"a\"}",
            "{\"name\":\"Market\",\"familyId\":\"" + otherFamily + "\"}",
            "{\"name\":\"Market\",\"userId\":\"" + user + "\"}", "{\"name\":"};
        for (String body : invalid) {
            mockMvc.perform(post("/families/me/stores").cookie(cookie())
                            .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        }
        mockMvc.perform(post("/families/me/stores").cookie(cookie()).param("familyId", otherFamily.toString())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Market\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        mockMvc.perform(get("/families/me/stores").cookie(cookie()).param("familyId", otherFamily.toString()))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/families/me/stores")).andExpect(status().isForbidden());
        mockMvc.perform(post("/families/me/stores").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Market\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/families/me/stores/" + UUID.randomUUID()).cookie(cookie()))
                .andExpect(status().isForbidden());
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        mockMvc.perform(get("/families/me/stores").cookie(cookie())).andExpect(status().isConflict());
        mockMvc.perform(post("/families/me/stores").cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Market\"}"))
                .andExpect(status().isConflict());
        assertEquals(0, countStores());
    }

    @Test
    void rollsBackWhenFailureFollowsInsert() {
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("failure after insert");
        }).when(stores).create(any(), anyString());
        assertThrows(ServletException.class, () -> mockMvc.perform(post("/families/me/stores").cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Market\"}")));
        assertEquals(0, countStores());
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(user));
    }

    private int countStores() {
        return jdbc.queryForObject("SELECT count(*) FROM store WHERE family_id = ?", Integer.class, family);
    }
}
