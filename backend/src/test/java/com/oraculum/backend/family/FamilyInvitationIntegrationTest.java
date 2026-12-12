package com.oraculum.backend.family;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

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
    @Autowired private FamilyInvitationService service;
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
            for (String table : List.of("purchase_item", "purchase", "pantry_entry", "shopping_list_item",
                    "receipt_description_mapping", "product", "store", "family_member", "family_invitation")) {
                jdbc.update("DELETE FROM " + table + " WHERE family_id = ?", family);
            }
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

    String tokenFor(UUID user) throws Exception {
        return generate(user).get("token").asText();
    }

    String body(String token) {
        return "{\"token\":\"" + token + "\"}";
    }

    org.springframework.test.web.servlet.ResultActions lookup(String token) throws Exception {
        return mockMvc.perform(post("/families/invitations/lookup").contentType(MediaType.APPLICATION_JSON).content(body(token)));
    }

    org.springframework.test.web.servlet.ResultActions accept(UUID user, String token) throws Exception {
        return mockMvc.perform(as(user, post("/families/invitations/accept")).contentType(MediaType.APPLICATION_JSON).content(body(token)));
    }

    String statusOf(String token) {
        return jdbc.queryForObject("SELECT status FROM family_invitation WHERE token_hash = ?", String.class, InvitationToken.hash(token));
    }

    @Test
    void opensTheInvitationWithoutSessionShowingOnlyTheFamilyNameAndExpiry() throws Exception {
        UUID owner = user("a@example.test");
        familyWith(owner);
        JsonNode invitation = generate(owner);
        String response = lookup(invitation.get("token").asText())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.familyName").value("Silva"))
                .andExpect(jsonPath("$.expiresAt").value(invitation.get("expiresAt").asText()))
                .andReturn().getResponse().getContentAsString();
        assertEquals(2, json.readTree(response).size());
    }

    @Test
    void everyInvitationThatIsNotValidGetsTheSameAnswerWithoutTheFamily() throws Exception {
        UUID owner = user("a@example.test");
        UUID family = familyWith(owner);
        String expired = tokenFor(owner);
        jdbc.update("UPDATE family_invitation SET expires_at = CURRENT_TIMESTAMP - INTERVAL '1 second' WHERE token_hash = ?", InvitationToken.hash(expired));
        String revoked = tokenFor(owner);
        String used = tokenFor(owner);
        UUID guest = user("b@example.test");
        accept(guest, used).andExpect(status().isOk());
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", guest);
        jdbc.update("UPDATE family_invitation SET status = 'REVOKED' WHERE token_hash = ?", InvitationToken.hash(revoked));
        UUID other = user("c@example.test");

        String expected = null;
        for (String token : List.of(expired, revoked, used, InvitationToken.generate(), "x", "")) {
            String lookupBody = lookup(token).andExpect(status().isNotFound()).andReturn().getResponse().getContentAsString();
            String acceptBody = accept(other, token).andExpect(status().isNotFound()).andReturn().getResponse().getContentAsString();
            assertEquals(lookupBody, acceptBody);
            assertFalse(lookupBody.contains("Silva"), lookupBody);
            if (expected == null) expected = lookupBody;
            assertEquals(expected, lookupBody, token);
        }
        assertEquals("INVITATION_INVALID", json.readTree(expected).get("code").asText());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM user_family WHERE user_id = ?", Integer.class, other));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM user_family WHERE family_id = ?", Integer.class, family));
    }

    @Test
    void acceptingJoinsTheFamilyConsumesTheInvitationAndCreatesNoMember() throws Exception {
        UUID owner = user("a@example.test");
        UUID family = familyWith(owner);
        jdbc.update("INSERT INTO family_member (id, family_id, name) VALUES (?, ?, ?)", UUID.randomUUID(), family, "Rafael");
        String token = tokenFor(owner);
        UUID guest = user("b@example.test");

        accept(guest, token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(family.toString()))
                .andExpect(jsonPath("$.name").value("Silva"));
        assertEquals(family, jdbc.queryForObject("SELECT family_id FROM user_family WHERE user_id = ?", UUID.class, guest));
        assertEquals("ACCEPTED", statusOf(token));
        assertEquals(guest, jdbc.queryForObject("SELECT accepted_by FROM family_invitation WHERE token_hash = ?", UUID.class, InvitationToken.hash(token)));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM family_member WHERE family_id = ?", Integer.class, family));
        mockMvc.perform(as(guest, get("/families/me/users")))
                .andExpect(jsonPath("$.length()").value(2));
        accept(guest, token).andExpect(status().isNotFound());
    }

    @Test
    void refusesWhoAlreadyHasAFamilyAndAFamilyThatFilledUpWithoutConsumingTheInvitation() throws Exception {
        UUID owner = user("a@example.test");
        UUID family = familyWith(owner);
        String token = tokenFor(owner);
        UUID settled = user("b@example.test");
        UUID settledFamily = familyWith(settled);
        accept(settled, token)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_IN_FAMILY"));
        accept(owner, token).andExpect(jsonPath("$.code").value("ALREADY_IN_FAMILY"));
        assertEquals(settledFamily, jdbc.queryForObject("SELECT family_id FROM user_family WHERE user_id = ?", UUID.class, settled));
        assertEquals("ACTIVE", statusOf(token));

        UUID partner = user("c@example.test");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", partner, family);
        UUID late = user("d@example.test");
        accept(late, token)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("FAMILY_FULL"));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM user_family WHERE user_id = ?", Integer.class, late));
        assertEquals("ACTIVE", statusOf(token));
    }

    @Test
    void acceptRequiresSessionAndAnExactBody() throws Exception {
        UUID owner = user("a@example.test");
        familyWith(owner);
        String token = tokenFor(owner);
        mockMvc.perform(post("/families/invitations/accept").contentType(MediaType.APPLICATION_JSON).content(body(token)))
                .andExpect(status().isForbidden());
        UUID guest = user("b@example.test");
        for (String content : List.of("{\"token\":\"" + token + "\",\"extra\":1}", "{\"token\":1}", "[]", "")) {
            mockMvc.perform(as(guest, post("/families/invitations/accept")).contentType(MediaType.APPLICATION_JSON).content(content))
                    .andExpect(status().isBadRequest());
        }
        mockMvc.perform(post("/families/invitations/lookup").param("token", token))
                .andExpect(status().isBadRequest());
        assertEquals("ACTIVE", statusOf(token));
    }

    @Test
    void twoPeopleAcceptingTheSameInvitationAtOnceLetOnlyOneIn() throws Exception {
        UUID owner = user("a@example.test");
        UUID family = familyWith(owner);
        String token = tokenFor(owner);
        UUID first = user("b@example.test");
        UUID second = user("c@example.test");

        List<String> outcomes = race(() -> outcome(first, token), () -> outcome(second, token));
        assertEquals(List.of("INVITATION_INVALID", "OK"), outcomes.stream().sorted().toList());
        assertEquals(2, jdbc.queryForObject("SELECT COUNT(*) FROM user_family WHERE family_id = ?", Integer.class, family));
    }

    @Test
    void onePersonAcceptingTwoInvitationsAtOnceJoinsOnlyOneFamily() throws Exception {
        UUID firstOwner = user("a@example.test");
        UUID secondOwner = user("b@example.test");
        familyWith(firstOwner);
        familyWith(secondOwner);
        String firstToken = tokenFor(firstOwner);
        String secondToken = tokenFor(secondOwner);
        UUID guest = user("c@example.test");

        List<String> outcomes = race(() -> outcome(guest, firstToken), () -> outcome(guest, secondToken));
        assertEquals(List.of("ALREADY_IN_FAMILY", "OK"), outcomes.stream().sorted().toList());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM user_family WHERE user_id = ?", Integer.class, guest));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM family_invitation WHERE token_hash IN (?, ?) AND status = 'ACTIVE'",
                Integer.class, InvitationToken.hash(firstToken), InvitationToken.hash(secondToken)));
    }

    String outcome(UUID user, String token) {
        try {
            service.accept(user, token);
            return "OK";
        } catch (InvitationException exception) {
            return exception.code();
        }
    }

    List<String> race(Callable<String> left, Callable<String> right) throws Exception {
        CyclicBarrier start = new CyclicBarrier(2);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<String> a = pool.submit(() -> {
                start.await();
                return left.call();
            });
            Future<String> b = pool.submit(() -> {
                start.await();
                return right.call();
            });
            return List.of(a.get(), b.get());
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void theSecondUserSeesAndChangesTheSameDataInEveryArea() throws Exception {
        UUID owner = user("a@example.test");
        familyWith(owner);
        UUID guest = user("b@example.test");
        accept(guest, tokenFor(owner)).andExpect(status().isOk());

        JsonNode product = created(guest, "/families/me/products", "{\"name\":\"Milk\",\"category\":\"dairy_eggs_deli\",\"unit\":\"litro\"}");
        JsonNode store = created(guest, "/families/me/stores", "{\"name\":\"Market\"}");
        created(guest, "/families/me/members", "{\"name\":\"Helena\"}");
        created(guest, "/families/me/shopping-list/items", "{\"productId\":\"" + product.get("id").asText() + "\"}");
        mockMvc.perform(as(guest, post("/families/me/pantry/entries")).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":\"" + product.get("id").asText() + "\",\"quantity\":\"2\"}"))
                .andExpect(result -> assertTrue(result.getResponse().getStatus() < 300, String.valueOf(result.getResponse().getStatus())));
        created(guest, "/families/me/purchases", "{\"date\":\"2026-12-12\",\"storeId\":\"" + store.get("id").asText()
                + "\",\"items\":[{\"productId\":\"" + product.get("id").asText() + "\",\"quantity\":\"1\",\"unitPrice\":\"5.00\"}]}");
        mockMvc.perform(as(guest, org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/families/me"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Silva Souza\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(as(owner, get("/families/me"))).andExpect(jsonPath("$.name").value("Silva Souza"));
        mockMvc.perform(as(owner, get("/families/me/products"))).andExpect(jsonPath("$[0].name").value("Milk"));
        mockMvc.perform(as(owner, get("/families/me/stores"))).andExpect(jsonPath("$[0].name").value("Market"));
        mockMvc.perform(as(owner, get("/families/me/members"))).andExpect(jsonPath("$[0].name").value("Helena"));
        mockMvc.perform(as(owner, get("/families/me/shopping-list"))).andExpect(jsonPath("$.length()").value(1));
        mockMvc.perform(as(owner, get("/families/me/pantry"))).andExpect(jsonPath("$.length()").value(1));
        mockMvc.perform(as(owner, get("/families/me/purchases"))).andExpect(jsonPath("$.length()").value(1));
    }

    JsonNode created(UUID user, String url, String content) throws Exception {
        String response = mockMvc.perform(as(user, post(url)).contentType(MediaType.APPLICATION_JSON).content(content))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(response);
    }

    @Test
    void invalidatingTheActiveInvitationIsImmediateIdempotentAndPerFamily() throws Exception {
        UUID owner = user("a@example.test");
        familyWith(owner);
        UUID other = user("b@example.test");
        familyWith(other);
        String token = tokenFor(owner);
        String otherToken = tokenFor(other);

        mockMvc.perform(as(owner, delete("/families/me/invitations/active"))).andExpect(status().isNoContent());
        assertEquals("REVOKED", statusOf(token));
        lookup(token).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("INVITATION_INVALID"));
        accept(user("c@example.test"), token).andExpect(status().isNotFound());
        mockMvc.perform(as(owner, get("/families/me/invitations/active"))).andExpect(jsonPath("$.invitation").isEmpty());
        mockMvc.perform(as(owner, delete("/families/me/invitations/active"))).andExpect(status().isNoContent());

        assertEquals("ACTIVE", statusOf(otherToken));
        lookup(otherToken).andExpect(status().isOk());
    }

    @Test
    void invalidatingRequiresAFamilySessionAndNoParameters() throws Exception {
        mockMvc.perform(as(user("a@example.test"), delete("/families/me/invitations/active")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("FAMILY_NOT_FOUND"));
        mockMvc.perform(delete("/families/me/invitations/active")).andExpect(status().isForbidden());
        UUID owner = user("b@example.test");
        familyWith(owner);
        String token = tokenFor(owner);
        mockMvc.perform(as(owner, delete("/families/me/invitations/active")).param("x", "1")).andExpect(status().isBadRequest());
        mockMvc.perform(as(owner, delete("/families/me/invitations/active")).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        assertEquals("ACTIVE", statusOf(token));
    }
}
