package com.oraculum.backend.security;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Feature 056, item 2: entradas malformadas nos endpoints públicos não viram erro 5xx. Fora desta lista, de propósito:
 * {@code GET /auth/federated/{provider}/start} com provedor desconhecido, que hoje responde 500 (achado baixo
 * no relatório, sem correção neste PR).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class PublicEndpointsIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM login_attempt WHERE email LIKE '%pub.test' OR email = '' OR email LIKE 'x%'");
    }

    private static MockHttpServletRequestBuilder json(String path, String body) {
        return post(path).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    @Test
    void malformedInputOnPublicEndpointsNeverReturnsServerError() throws Exception {
        String longEmail = "x".repeat(400) + "@pub.test";
        List<MockHttpServletRequestBuilder> requests = List.of(
                get("/auth/federated/outro/callback?code=a&state=b"),
                get("/auth/federated/google/callback"),
                get("/auth/federated/google/callback?code=a&state=not-a-jwt"),
                get("/families/me/calendar/callback"),
                get("/families/me/calendar/callback?code=a&state=not-a-jwt"),
                json("/auth/login", "{}"),
                json("/auth/login", "{\"email\":null,\"password\":null}"),
                json("/auth/login", "{\"email\":\"" + longEmail + "\",\"password\":\"x\"}"),
                json("/auth/login", "[]"),
                json("/auth/login", "not json"),
                json("/auth/register", "{}"),
                json("/auth/register", "{\"email\":null,\"password\":null}"),
                json("/auth/register", "{\"email\":\"" + longEmail + "\",\"password\":\"Valid123!\"}"),
                json("/auth/register", "{\"email\":\"a@pub.test\",\"password\":\"" + "A1!a".repeat(5000) + "\"}"),
                json("/families/invitations/lookup", "{}"),
                json("/families/invitations/lookup", "{\"token\":null}"),
                json("/families/invitations/lookup", "{\"token\":\"" + "a".repeat(5000) + "\"}"),
                json("/families/invitations/lookup", "not json"),
                post("/auth/expire-cookie").content("lixo"));
        List<String> failures = new ArrayList<>();
        for (MockHttpServletRequestBuilder request : requests) {
            try {
                int status = mockMvc.perform(request).andReturn().getResponse().getStatus();
                if (status >= 500) {
                    failures.add(status + " em " + request.buildRequest(new org.springframework.mock.web.MockServletContext())
                            .getRequestURI());
                }
            } catch (Exception exception) {
                failures.add("exceção em " + request.buildRequest(new org.springframework.mock.web.MockServletContext())
                        .getRequestURI() + ": " + exception.getClass().getSimpleName());
            }
        }
        assertTrue(failures.isEmpty(), failures.toString());
    }
}
