package com.oraculum.backend.member;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.ZoneId;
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
class FamilyMemberBirthDateIntegrationTest {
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

    private ResultActions patchBirthDate(UUID id, String body) throws Exception {
        return mockMvc.perform(patch("/families/me/members/{id}/birth-date", id)
                .cookie(new Cookie("jwt", jwtService.generateToken(userId)))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private LocalDate stored() {
        return jdbc.queryForObject("SELECT birth_date FROM family_member WHERE id = ?", LocalDate.class, memberId);
    }

    @Test
    void savesValidDateAndListsIt() throws Exception {
        patchBirthDate(memberId, "{\"birthDate\":\"2018-03-05\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.birthDate").value("2018-03-05"))
                .andExpect(jsonPath("$.name").value("Ana"));
        assertEquals(LocalDate.of(2018, 3, 5), stored());
        mockMvc.perform(get("/families/me/members").cookie(new Cookie("jwt", jwtService.generateToken(userId))))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].birthDate").value("2018-03-05"));
    }

    @Test
    void nullClearsTheDate() throws Exception {
        patchBirthDate(memberId, "{\"birthDate\":\"2018-03-05\"}").andExpect(status().isOk());
        patchBirthDate(memberId, "{\"birthDate\":null}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.birthDate").doesNotExist());
        assertNull(stored());
    }

    @Test
    void acceptsTodayAndRejectsTomorrowInSaoPaulo() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.of("America/Sao_Paulo"));
        patchBirthDate(memberId, "{\"birthDate\":\"" + today + "\"}").andExpect(status().isOk());
        patchBirthDate(memberId, "{\"birthDate\":\"" + today.plusDays(1) + "\"}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_BIRTH_DATE"));
        assertEquals(today, stored());
    }

    @Test
    void rejectsBefore1900AndBadFormats() throws Exception {
        for (String body : new String[] {"{\"birthDate\":\"1899-12-31\"}", "{\"birthDate\":\"2020-13-40\"}",
                "{\"birthDate\":\"abc\"}", "{\"birthDate\":\"\"}", "{\"birthDate\":123}", "{\"birthDate\":", "{}", "{\"birthDate\":true}"}) {
            patchBirthDate(memberId, body).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_BIRTH_DATE"));
        }
        assertNull(stored());
    }

    @Test
    void rejectsMemberOfAnotherFamilyOrMissing() throws Exception {
        for (UUID id : new UUID[] {otherMemberId, UUID.randomUUID()}) {
            patchBirthDate(id, "{\"birthDate\":\"2018-03-05\"}").andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("MUTATION_REJECTED"))
                    .andExpect(jsonPath("$.error").value("Membro não encontrado na família atual."));
        }
        assertNull(jdbc.queryForObject("SELECT birth_date FROM family_member WHERE id = ?", LocalDate.class,
                otherMemberId));
    }
}
