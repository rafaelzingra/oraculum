package com.oraculum.backend.billreminder;

import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import com.oraculum.backend.calendar.TestCalendarConfiguration;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Dados e helpers comuns dos testes de integração das contas a pagar. */
abstract class BillReminderIntegrationSupport {
    static final String URL = "/families/me/bill-reminders";

    @Autowired protected MockMvc mockMvc;
    @Autowired protected JwtService jwtService;
    @Autowired protected JdbcTemplate jdbc;
    protected UUID user;
    protected UUID otherUser;
    protected UUID family;
    protected UUID otherFamily;

    @BeforeEach
    void setUpBillData() {
        TestCalendarConfiguration.FAKE.reset();
        user = UUID.randomUUID();
        otherUser = UUID.randomUUID();
        family = UUID.randomUUID();
        otherFamily = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?), (?, ?)", user, user + "@example.test", otherUser,
                otherUser + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", family, "Silva", otherFamily, "Souza");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?), (?, ?)", user, family, otherUser,
                otherFamily);
    }

    @AfterEach
    void cleanUpBillData() {
        jdbc.update("DELETE FROM user_family WHERE user_id IN (?, ?)", user, otherUser);
        // bill_reminder some junto com a família (ON DELETE CASCADE).
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id IN (?, ?)", user, otherUser);
    }

    protected MockHttpServletRequestBuilder as(UUID userId, MockHttpServletRequestBuilder request) {
        return request.cookie(new Cookie("jwt", jwtService.generateToken(userId)));
    }

    protected UUID addBill(UUID familyId, String name, int dueDay) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO bill_reminder (id, family_id, name, due_day) VALUES (?, ?, ?, ?)", id, familyId,
                name, dueDay);
        return id;
    }

    protected int billCount(UUID familyId) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM bill_reminder WHERE family_id = ?", Integer.class, familyId);
    }

    protected void assertNoGoogleCall() {
        org.junit.jupiter.api.Assertions.assertTrue(TestCalendarConfiguration.FAKE.calls.isEmpty());
    }
}
