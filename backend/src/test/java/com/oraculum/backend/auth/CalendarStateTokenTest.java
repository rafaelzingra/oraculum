package com.oraculum.backend.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import java.util.UUID;

import io.jsonwebtoken.JwtException;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

@Tag("unit")
class CalendarStateTokenTest {
    private final JwtService jwt = new JwtService("unit-test-secret-with-at-least-32-characters", 3600);

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void stateRoundTripsUserAndFamily() {
        UUID user = UUID.randomUUID();
        UUID family = UUID.randomUUID();
        JwtService.CalendarState state = jwt.parseCalendarState(jwt.generateCalendarState(user, family));
        assertEquals(user, state.userId());
        assertEquals(family, state.familyId());
    }

    @Test
    void stateIsRejectedAsSession() {
        String state = jwt.generateCalendarState(UUID.randomUUID(), UUID.randomUUID());
        assertThrows(JwtException.class, () -> jwt.parseToken(state));
    }

    @Test
    void sessionTokenIsRejectedAsState() {
        String session = jwt.generateToken(UUID.randomUUID());
        assertThrows(JwtException.class, () -> jwt.parseCalendarState(session));
        assertNotNull(jwt.parseToken(session).getSubject());
    }

    @Test
    void tamperedStateIsRejected() {
        String state = jwt.generateCalendarState(UUID.randomUUID(), UUID.randomUUID());
        assertThrows(JwtException.class, () -> jwt.parseCalendarState(state + "x"));
    }

    @Test
    void filterDoesNotAuthenticateWithAStateToken() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new Cookie("jwt", jwt.generateCalendarState(UUID.randomUUID(), UUID.randomUUID())));
        new JwtAuthenticationFilter(jwt).doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void filterAuthenticatesWithASessionToken() throws Exception {
        UUID user = UUID.randomUUID();
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new Cookie("jwt", jwt.generateToken(user)));
        new JwtAuthenticationFilter(jwt).doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
        assertEquals(user, SecurityContextHolder.getContext().getAuthentication().getPrincipal());
    }
}
