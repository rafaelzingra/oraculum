package com.oraculum.backend.member;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class FamilyMemberGenderIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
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
        jdbc.update("INSERT INTO family_member (id, family_id, name) VALUES (?, ?, ?), (?, ?, ?)",
                memberId, familyId, "Ana", otherMemberId, otherFamilyId, "Bia");
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM family_member WHERE family_id IN (?, ?)", familyId, otherFamilyId);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", userId);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", familyId, otherFamilyId);
        jdbc.update("DELETE FROM app_user WHERE id = ?", userId);
    }

    private Cookie cookie() {
        return new Cookie("jwt", jwtService.generateToken(userId));
    }

    private ResultActions patchGender(UUID id, String body) throws Exception {
        return mockMvc.perform(patch("/families/me/members/{id}/gender", id).cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions postMember(String body) throws Exception {
        return mockMvc.perform(post("/families/me/members").cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String stored(UUID id) {
        return jdbc.queryForObject("SELECT gender FROM family_member WHERE id = ?", String.class, id);
    }

    private int count() {
        return jdbc.queryForObject("SELECT count(*) FROM family_member WHERE family_id = ?", Integer.class, familyId);
    }

    @Test
    void existingMembersAreUnspecified() throws Exception {
        assertEquals("UNSPECIFIED", stored(memberId));
        mockMvc.perform(get("/families/me/members").cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].gender").value("UNSPECIFIED"));
    }

    @Test
    void createWithValidMissingAndNullGender() throws Exception {
        postMember("{\"name\":\"Carlos\",\"gender\":\"MALE\"}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.gender").value("MALE"));
        postMember("{\"name\":\"Carla\",\"gender\":\"FEMALE\"}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.gender").value("FEMALE"));
        postMember("{\"name\":\"Dudu\"}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.gender").value("UNSPECIFIED"));
        postMember("{\"name\":\"Edu\",\"gender\":null}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.gender").value("UNSPECIFIED"));
    }

    @Test
    void createWithInvalidGenderOrMalformedJsonCreatesNothing() throws Exception {
        for (String body : new String[] {"{\"name\":\"Carlos\",\"gender\":\"X\"}", "{\"name\":\"Carlos\",\"gender\":",
                "{\"name\":\"Carlos\",\"gender\":\"male\"}"}) {
            postMember(body).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_GENDER"));
        }
        assertEquals(1, count());
    }

    @Test
    void patchValidGender() throws Exception {
        patchGender(memberId, "{\"gender\":\"FEMALE\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.gender").value("FEMALE"))
                .andExpect(jsonPath("$.name").value("Ana"));
        assertEquals("FEMALE", stored(memberId));
        patchGender(memberId, "{\"gender\":\"UNSPECIFIED\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.gender").value("UNSPECIFIED"));
    }

    @Test
    void patchRejectsInvalidNullMissingAndMalformed() throws Exception {
        for (String body : new String[] {"{\"gender\":\"X\"}", "{\"gender\":null}", "{}", "{\"gender\":",
                "{\"gender\":1}"}) {
            patchGender(memberId, body).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_GENDER"))
                    .andExpect(jsonPath("$.error").value("Gênero inválido."));
        }
        assertEquals("UNSPECIFIED", stored(memberId));
    }

    @Test
    void patchRejectsMemberOfAnotherFamily() throws Exception {
        patchGender(otherMemberId, "{\"gender\":\"MALE\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"));
        assertEquals("UNSPECIFIED", stored(otherMemberId));
    }

    @Test
    void otherMemberResponsesCarryGender() throws Exception {
        patchGender(memberId, "{\"gender\":\"MALE\"}").andExpect(status().isOk());
        mockMvc.perform(patch("/families/me/members/{id}", memberId).cookie(cookie())
                .contentType(MediaType.APPLICATION_JSON).content("{\"responsible\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.gender").value("MALE"));
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/families/me/members/{id}/primary", memberId).cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].gender").value("MALE"));
        mockMvc.perform(delete("/families/me/primary-responsible").cookie(cookie()))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].gender").value("MALE"));
    }
}
