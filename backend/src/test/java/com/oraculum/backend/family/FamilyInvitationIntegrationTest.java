package com.oraculum.backend.family;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class FamilyInvitationIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private ObjectMapper json;
    private final List<UUID> users = new ArrayList<>();
    private final List<UUID> families = new ArrayList<>();

    @BeforeEach
    void setUp() {
        users.clear();
        families.clear();
    }

    @AfterEach
    void cleanUp() {
        for (UUID family : families) {
            jdbc.update("DELETE FROM family_invitation WHERE family_id = ?", family);
            jdbc.update("DELETE FROM family_member WHERE family_id = ?", family);
        }
        for (UUID user : users) jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        for (UUID family : families) jdbc.update("DELETE FROM family WHERE id = ?", family);
        for (UUID user : users) jdbc.update("DELETE FROM app_user WHERE id = ?", user);
    }

    UUID user(String email) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", id, id + "-" + email);
        users.add(id);
        return id;
    }

    String emailOf(UUID user) {
        return jdbc.queryForObject("SELECT email FROM app_user WHERE id = ?", String.class, user);
    }

    UUID familyWith(UUID... members) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?)", id, "Silva");
        families.add(id);
        for (UUID member : members) jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", member, id);
        return id;
    }

    MockHttpServletRequestBuilder as(UUID user, MockHttpServletRequestBuilder request) {
        return request.cookie(new Cookie("jwt", jwtService.generateToken(user)));
    }

    JsonNode generate(UUID user) throws Exception {
        String body = mockMvc.perform(as(user, post("/families/me/invitations")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(body);
    }

    @Test
    void generatesAnUnguessableLinkTokenValidForSevenDaysAndStoresOnlyItsHash() throws Exception {
        UUID owner = user("a@example.test");
        UUID family = familyWith(owner);
        JsonNode invitation = generate(owner);

        String token = invitation.get("token").asText();
        assertTrue(token.matches("[A-Za-z0-9_-]{43}"), token);
        Instant expiresAt = Instant.parse(invitation.get("expiresAt").asText());
        Duration validity = Duration.between(Instant.now(), expiresAt);
        assertTrue(validity.compareTo(Duration.ofDays(7).minusMinutes(1)) > 0 && validity.compareTo(Duration.ofDays(7)) <= 0, validity.toString());

        assertEquals(InvitationToken.hash(token),
                jdbc.queryForObject("SELECT token_hash FROM family_invitation WHERE family_id = ?", String.class, family));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM family_invitation WHERE token_hash = ?", Integer.class, token));

        mockMvc.perform(as(owner, get("/families/me/invitations/active")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.invitation.expiresAt").value(invitation.get("expiresAt").asText()));
    }

    @Test
    void aNewInvitationRevokesThePreviousOneAndTheDatabaseKeepsOneActivePerFamily() throws Exception {
        UUID owner = user("a@example.test");
        UUID family = familyWith(owner);
        String first = generate(owner).get("token").asText();
        String second = generate(owner).get("token").asText();
        assertFalse(first.equals(second));

        assertEquals("REVOKED", jdbc.queryForObject("SELECT status FROM family_invitation WHERE token_hash = ?", String.class, InvitationToken.hash(first)));
        assertEquals("ACTIVE", jdbc.queryForObject("SELECT status FROM family_invitation WHERE token_hash = ?", String.class, InvitationToken.hash(second)));
        assertThrows(DataIntegrityViolationException.class, () -> jdbc.update("""
                INSERT INTO family_invitation (id, family_id, token_hash, created_by, expires_at, status)
                VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP + INTERVAL '1 day', 'ACTIVE')
                """, UUID.randomUUID(), family, InvitationToken.hash("other"), owner));
    }

    @Test
    void refusesToInviteWhenTheFamilyAlreadyHasTwoUsers() throws Exception {
        UUID owner = user("a@example.test");
        UUID partner = user("b@example.test");
        UUID family = familyWith(owner, partner);
        mockMvc.perform(as(owner, post("/families/me/invitations")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("FAMILY_FULL"));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM family_invitation WHERE family_id = ?", Integer.class, family));
    }

    @Test
    void reportsNoActiveInvitationAndListsOnlyTheUsersOfTheOwnFamily() throws Exception {
        UUID owner = user("a@example.test");
        UUID partner = user("b@example.test");
        UUID stranger = user("c@example.test");
        familyWith(owner, partner);
        familyWith(stranger);

        mockMvc.perform(as(owner, get("/families/me/invitations/active")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.invitation").isEmpty());
        mockMvc.perform(as(partner, get("/families/me/users")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].email").value(emailOf(owner)))
                .andExpect(jsonPath("$[1].email").value(emailOf(partner)))
                .andExpect(jsonPath("$[0].id").doesNotExist());
        mockMvc.perform(as(stranger, get("/families/me/users")))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].email").value(emailOf(stranger)));
    }

    @Test
    void rejectsWithoutFamilyWithoutSessionAndWithUnexpectedInput() throws Exception {
        UUID lonely = user("a@example.test");
        for (MockHttpServletRequestBuilder request : List.of(post("/families/me/invitations"),
                get("/families/me/invitations/active"), get("/families/me/users"))) {
            mockMvc.perform(as(lonely, request))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.code").value("FAMILY_NOT_FOUND"));
        }
        mockMvc.perform(post("/families/me/invitations")).andExpect(status().isForbidden());

        UUID owner = user("b@example.test");
        familyWith(owner);
        mockMvc.perform(as(owner, post("/families/me/invitations").param("days", "30")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        mockMvc.perform(as(owner, post("/families/me/invitations").contentType(MediaType.APPLICATION_JSON).content("{\"days\":30}")))
                .andExpect(status().isBadRequest());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM family_invitation WHERE created_by = ?", Integer.class, owner));
    }
}
