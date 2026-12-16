package com.oraculum.backend.member;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.reset;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
class FamilyPrimaryIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @MockitoSpyBean private FamilyMemberRepository repository;
    private UUID userId;
    private UUID familyId;
    private UUID first;
    private UUID second;
    private UUID nonResponsible;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        familyId = UUID.randomUUID();
        first = UUID.randomUUID();
        second = UUID.randomUUID();
        nonResponsible = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", userId, userId + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?)", familyId, "Family");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", userId, familyId);
        jdbc.update("INSERT INTO family_member (id, family_id, name, responsible) VALUES "
                + "(?, ?, 'First', TRUE), (?, ?, 'Second', TRUE), (?, ?, 'Third', FALSE)",
                first, familyId, second, familyId, nonResponsible, familyId);
    }

    @AfterEach
    void cleanUp() {
        reset(repository);
        jdbc.update("DELETE FROM family_member WHERE family_id = ?", familyId);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", userId);
        jdbc.update("DELETE FROM family WHERE id = ?", familyId);
        jdbc.update("DELETE FROM app_user WHERE id = ?", userId);
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(userId));
    }

    @Test
    void selectsReplacesClearsAndRemovesPrimaryWithoutChangingOtherResponsible() throws Exception {
        mockMvc.perform(put("/families/me/members/{id}/primary", first).cookie(cookie()))
                .andExpect(status().isOk());
        assertEquals(true, jdbc.queryForObject("SELECT primary_responsible FROM family_member WHERE id = ?", Boolean.class, first));
        mockMvc.perform(put("/families/me/members/{id}/primary", second).cookie(cookie()))
                .andExpect(status().isOk());
        assertEquals(1, countPrimary());
        assertEquals(true, jdbc.queryForObject("SELECT responsible FROM family_member WHERE id = ?", Boolean.class, first));
        mockMvc.perform(put("/families/me/members/{id}/primary", nonResponsible).cookie(cookie()))
                .andExpect(status().isBadRequest());
        mockMvc.perform(put("/families/me/members/{id}/primary", UUID.randomUUID()).cookie(cookie()))
                .andExpect(status().isBadRequest());
        mockMvc.perform(delete("/families/me/primary-responsible").cookie(cookie())).andExpect(status().isOk());
        assertEquals(0, countPrimary());
        mockMvc.perform(put("/families/me/members/{id}/primary", first).cookie(cookie())).andExpect(status().isOk());
        mockMvc.perform(patch("/families/me/members/{id}", first).cookie(cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"responsible\":false}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.primary").value(false));
        assertEquals(0, countPrimary());
        mockMvc.perform(put("/families/me/members/{id}/primary", second).cookie(cookie())).andExpect(status().isOk());
        mockMvc.perform(delete("/families/me/members/{id}", second).cookie(cookie())).andExpect(status().isNoContent());
        assertEquals(0, countPrimary());
        mockMvc.perform(delete("/families/me/primary-responsible")).andExpect(status().isForbidden());
    }

    @Test
    void failedReplacementRollsBackPreviousDesignation() throws Exception {
        mockMvc.perform(put("/families/me/members/{id}/primary", first).cookie(cookie())).andExpect(status().isOk());
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("unexpected failure");
        }).when(repository).setPrimary(any(), any());
        org.junit.jupiter.api.Assertions.assertThrows(ServletException.class,
                () -> mockMvc.perform(put("/families/me/members/{id}/primary", second).cookie(cookie())));
        assertEquals(true, jdbc.queryForObject("SELECT primary_responsible FROM family_member WHERE id = ?", Boolean.class, first));
        assertEquals(false, jdbc.queryForObject("SELECT primary_responsible FROM family_member WHERE id = ?", Boolean.class, second));
    }

    @Test
    void rejectsAnotherFamilysMemberAndAnAccountWithoutFamily() throws Exception {
        UUID otherFamily = UUID.randomUUID();
        UUID otherMember = UUID.randomUUID();
        UUID otherUser = UUID.randomUUID();
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?)", otherFamily, "Other");
        jdbc.update("INSERT INTO family_member (id, family_id, name, responsible) VALUES (?, ?, ?, TRUE)",
                otherMember, otherFamily, "Other member");
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", otherUser, otherUser + "@example.test");
        try {
            mockMvc.perform(put("/families/me/members/{id}/primary", otherMember).cookie(cookie()))
                    .andExpect(status().isBadRequest());
            assertEquals(false, jdbc.queryForObject("SELECT primary_responsible FROM family_member WHERE id = ?",
                    Boolean.class, otherMember));
            mockMvc.perform(delete("/families/me/primary-responsible")
                            .cookie(new Cookie("jwt", jwtService.generateToken(otherUser))))
                    .andExpect(status().isConflict());
            mockMvc.perform(put("/families/me/members/{id}/primary", first)).andExpect(status().isForbidden());
        } finally {
            jdbc.update("DELETE FROM family_member WHERE id = ?", otherMember);
            jdbc.update("DELETE FROM family WHERE id = ?", otherFamily);
            jdbc.update("DELETE FROM app_user WHERE id = ?", otherUser);
        }
    }

    private int countPrimary() {
        return jdbc.queryForObject("SELECT count(*) FROM family_member WHERE family_id = ? AND primary_responsible",
                Integer.class, familyId);
    }
}
