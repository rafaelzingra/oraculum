package com.oraculum.backend.member;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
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
class FamilyMemberEditIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @MockitoSpyBean private FamilyMemberRepository repository;
    private UUID userId;
    private UUID familyId;
    private UUID otherFamilyId;
    private UUID memberId;
    private UUID otherMemberId;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        familyId = UUID.randomUUID();
        otherFamilyId = UUID.randomUUID();
        memberId = UUID.randomUUID();
        otherMemberId = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", userId, userId + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", familyId, "Family", otherFamilyId, "Other");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", userId, familyId);
        jdbc.update("INSERT INTO family_member (id, family_id, name, responsible, primary_responsible) "
                + "VALUES (?, ?, ?, TRUE, TRUE), (?, ?, ?, FALSE, FALSE)",
                memberId, familyId, "Old", otherMemberId, otherFamilyId, "Same");
    }

    @AfterEach
    void cleanUp() {
        reset(repository);
        jdbc.update("DELETE FROM family_member WHERE family_id IN (?, ?)", familyId, otherFamilyId);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", userId);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", familyId, otherFamilyId);
        jdbc.update("DELETE FROM app_user WHERE id = ?", userId);
    }

    @Test
    void editsNameOfPrimaryWithoutChangingOtherAttributesOrFamily() throws Exception {
        UUID namesake = UUID.randomUUID();
        jdbc.update("INSERT INTO family_member (id, family_id, name) VALUES (?, ?, ?)", namesake, familyId, "Same");
        mockMvc.perform(patch("/families/me/members/{id}/name", memberId)
                        .cookie(new Cookie("jwt", jwtService.generateToken(userId)))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"  Same  \"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(memberId.toString()))
                .andExpect(jsonPath("$.name").value("Same"))
                .andExpect(jsonPath("$.responsible").value(true)).andExpect(jsonPath("$.primary").value(true));
        assertEquals(familyId, jdbc.queryForObject("SELECT family_id FROM family_member WHERE id = ?", UUID.class, memberId));
        assertEquals("Same", jdbc.queryForObject("SELECT name FROM family_member WHERE id = ?", String.class, namesake));
        assertEquals(true, jdbc.queryForObject("SELECT primary_responsible FROM family_member WHERE id = ?", Boolean.class, memberId));
        mockMvc.perform(patch("/families/me/members/{id}/name", otherMemberId)
                        .cookie(new Cookie("jwt", jwtService.generateToken(userId)))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Changed\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/families/me/members/{id}/name", UUID.randomUUID())
                        .cookie(new Cookie("jwt", jwtService.generateToken(userId)))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Changed\"}"))
                .andExpect(status().isBadRequest());
        assertEquals("Same", jdbc.queryForObject("SELECT name FROM family_member WHERE id = ?", String.class, otherMemberId));
        mockMvc.perform(patch("/families/me/members/{id}/name", memberId)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Changed\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void rollsBackWhenUpdateFailsAfterWrite() {
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("unexpected failure");
        }).when(repository).updateName(any(), any(), any());
        assertThrows(ServletException.class, () -> mockMvc.perform(
                patch("/families/me/members/{id}/name", memberId)
                        .cookie(new Cookie("jwt", jwtService.generateToken(userId)))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Changed\"}")));
        assertEquals("Old", jdbc.queryForObject("SELECT name FROM family_member WHERE id = ?", String.class, memberId));
    }
}
