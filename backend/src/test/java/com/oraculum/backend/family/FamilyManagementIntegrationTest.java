package com.oraculum.backend.family;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.reset;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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
class FamilyManagementIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @MockitoSpyBean private FamilyRepository repository;
    private UUID userId;
    private UUID familyId;
    private UUID otherFamilyId;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        familyId = UUID.randomUUID();
        otherFamilyId = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", userId, userId + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", familyId, "Old", otherFamilyId, "Same");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", userId, familyId);
    }

    @AfterEach
    void cleanUp() {
        reset(repository);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", userId);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", familyId, otherFamilyId);
        jdbc.update("DELETE FROM app_user WHERE id = ?", userId);
    }

    @Test
    void editsOnlyAuthenticatedFamilyAndAllowsDuplicateNames() throws Exception {
        mockMvc.perform(patch("/families/me")
                        .cookie(new Cookie("jwt", jwtService.generateToken(userId)))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"  Same  \"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(familyId.toString()))
                .andExpect(jsonPath("$.name").value("Same"));
        assertEquals("Same", jdbc.queryForObject("SELECT name FROM family WHERE id = ?", String.class, familyId));
        assertEquals("Same", jdbc.queryForObject("SELECT name FROM family WHERE id = ?", String.class, otherFamilyId));
        mockMvc.perform(patch("/families/me").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"XX\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void rejectsWithoutFamilyAndRollsBackUnexpectedFailure() throws Exception {
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("unexpected failure");
        }).when(repository).updateName(any(), any());
        org.junit.jupiter.api.Assertions.assertThrows(ServletException.class,
                () -> mockMvc.perform(patch("/families/me")
                        .cookie(new Cookie("jwt", jwtService.generateToken(userId)))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Changed\"}")));
        assertEquals("Old", jdbc.queryForObject("SELECT name FROM family WHERE id = ?", String.class, familyId));
        reset(repository);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", userId);
        mockMvc.perform(patch("/families/me")
                        .cookie(new Cookie("jwt", jwtService.generateToken(userId)))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Changed\"}"))
                .andExpect(status().isConflict());
    }
}
