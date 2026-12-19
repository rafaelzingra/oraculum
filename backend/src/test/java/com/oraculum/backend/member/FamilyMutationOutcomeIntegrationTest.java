package com.oraculum.backend.member;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.reset;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import com.oraculum.backend.family.FamilyRepository;
import com.oraculum.backend.family.FamilyService;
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
class FamilyMutationOutcomeIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private FamilyService familyService;
    @Autowired private FamilyMemberService memberService;
    @MockitoSpyBean private FamilyRepository familyRepository;
    @MockitoSpyBean private FamilyMemberRepository memberRepository;

    private UUID userId;
    private UUID familyId;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        familyId = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", userId, userId + "@example.test");
    }

    @AfterEach
    void cleanUp() {
        reset(familyRepository, memberRepository);
        jdbc.update("DELETE FROM family_member WHERE family_id = ?", familyId);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", userId);
        jdbc.update("DELETE FROM family WHERE id = ?", familyId);
        jdbc.update("DELETE FROM app_user WHERE id = ?", userId);
    }

    @Test
    void familyCreationRollsBackWhenAssociationFails() {
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("unexpected persistence failure");
        }).when(familyRepository).associate(any(), any());

        assertThrows(IllegalStateException.class, () -> familyService.create(userId, "New family"));
        assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM user_family WHERE user_id = ?", Integer.class, userId));
        assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM family WHERE name = 'New family'", Integer.class));
    }

    @Test
    void memberCreationRollsBackAndUnexpectedFailureIsNotAConfirmedRejection() throws Exception {
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?)", familyId, "Family");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", userId, familyId);
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("unexpected persistence failure");
        }).when(memberRepository).create(any(), any(), anyBoolean(), any());

        assertThrows(ServletException.class, () -> mockMvc.perform(post("/families/me/members")
                .cookie(new Cookie("jwt", jwtService.generateToken(userId)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"New member\"}")));
        assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM family_member WHERE family_id = ?",
                Integer.class, familyId));
    }

    @Test
    void validationFailureIsRecognizableAsConfirmedRejection() throws Exception {
        mockMvc.perform(post("/families")
                        .cookie(new Cookie("jwt", jwtService.generateToken(userId)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
    }

    @Test
    void responsibilityChangeAndRemovalRollBackOnUnexpectedFailures() {
        UUID memberId = UUID.randomUUID();
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?)", familyId, "Family");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", userId, familyId);
        jdbc.update("INSERT INTO family_member (id, family_id, name) VALUES (?, ?, ?)", memberId, familyId, "Member");
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("unexpected update failure");
        }).when(memberRepository).updateResponsible(eq(memberId), eq(familyId), anyBoolean());
        doAnswer(invocation -> {
            invocation.callRealMethod();
            throw new IllegalStateException("unexpected delete failure");
        }).when(memberRepository).delete(memberId, familyId);

        assertThrows(IllegalStateException.class, () -> memberService.updateResponsible(userId, memberId, true));
        assertEquals(false, jdbc.queryForObject("SELECT responsible FROM family_member WHERE id = ?",
                Boolean.class, memberId));
        assertThrows(IllegalStateException.class, () -> memberService.delete(userId, memberId));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM family_member WHERE id = ?", Integer.class, memberId));
    }
}
