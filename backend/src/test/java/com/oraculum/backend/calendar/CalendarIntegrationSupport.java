package com.oraculum.backend.calendar;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import java.util.List;
import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/** Dados e helpers comuns dos testes de integração do calendário. */
abstract class CalendarIntegrationSupport {
    static final String KEY = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
    static final String URL = "/families/me/calendar";

    @Autowired protected MockMvc mockMvc;
    @Autowired protected JwtService jwtService;
    @Autowired protected JdbcTemplate jdbc;
    protected final FakeGoogleCalendarClient google = TestCalendarConfiguration.FAKE;
    protected UUID user;
    protected UUID otherUser;
    protected UUID family;
    protected UUID otherFamily;
    protected String userEmail;
    protected String otherUserEmail;

    @BeforeEach
    void setUpCalendarData() {
        google.reset();
        user = UUID.randomUUID();
        otherUser = UUID.randomUUID();
        family = UUID.randomUUID();
        otherFamily = UUID.randomUUID();
        userEmail = user + "@example.test";
        otherUserEmail = otherUser + "@example.test";
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?), (?, ?)", user, userEmail, otherUser,
                otherUserEmail);
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", family, "Silva", otherFamily, "Souza");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?), (?, ?)", user, family, otherUser,
                otherFamily);
    }

    @AfterEach
    void cleanUpCalendarData() {
        for (UUID id : List.of(family, otherFamily)) {
            jdbc.update("DELETE FROM family_calendar_share WHERE family_id = ?", id);
            jdbc.update("DELETE FROM family_calendar WHERE family_id = ?", id);
        }
        jdbc.update("DELETE FROM user_family WHERE user_id IN (SELECT id FROM app_user WHERE email LIKE '%@example.test'"
                + " AND id IN (?, ?, ?))", user, otherUser, extraUser());
        for (UUID extra : extraUsers) {
            jdbc.update("DELETE FROM user_family WHERE user_id = ?", extra);
            jdbc.update("DELETE FROM app_user WHERE id = ?", extra);
        }
        extraUsers.clear();
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id IN (?, ?, ?)", user, otherUser, extraUser());
    }

    private UUID extraUser;
    private final List<UUID> extraUsers = new java.util.ArrayList<>();

    protected UUID extraUser() {
        return extraUser == null ? new UUID(0, 0) : extraUser;
    }

    protected UUID addMember(UUID familyId, String email) {
        extraUser = UUID.randomUUID();
        extraUsers.add(extraUser);
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", extraUser, email);
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", extraUser, familyId);
        return extraUser;
    }

    protected MockHttpServletRequestBuilder as(UUID userId, MockHttpServletRequestBuilder request) {
        return request.cookie(new Cookie("jwt", jwtService.generateToken(userId)));
    }

    protected MockHttpServletRequestBuilder callback(String code, String state) {
        return get(URL + "/callback").param("code", code).param("state", state);
    }

    protected String stateOf(UUID userId, UUID familyId) {
        return jwtService.generateCalendarState(userId, familyId);
    }

    protected void connectAs(UUID userId, UUID familyId) throws Exception {
        mockMvc.perform(callback("ok", stateOf(userId, familyId)));
    }

    protected static MockHttpServletRequestBuilder delete(String url) {
        return MockMvcRequestBuilders.delete(url);
    }
}
