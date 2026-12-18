package com.oraculum.backend.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Feature 044: idioma da conta e idioma da requisição. */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class UserLanguageIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private JdbcTemplate jdbc;
    private UUID user;
    private UUID other;

    @BeforeEach
    void setUp() {
        user = UUID.randomUUID();
        other = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?), (?, ?)", user, user + "@lang.test", other,
                other + "@lang.test");
    }

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM app_user WHERE email LIKE '%@lang.test'");
    }

    private MockHttpServletRequestBuilder as(UUID id, MockHttpServletRequestBuilder request) {
        return request.cookie(new Cookie("jwt", jwtService.generateToken(id)));
    }

    private MockHttpServletRequestBuilder language(String body) {
        return put("/auth/me/language").contentType(MediaType.APPLICATION_JSON).content(body);
    }

    @Test
    void newAccountIsPortugueseAndRegisterReturnsIt() throws Exception {
        mockMvc.perform(as(user, get("/auth/me"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.language").value("pt"));
        String email = UUID.randomUUID() + "@lang.test";
        mockMvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Abcdef12!x\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.language").value("pt"));
    }

    @Test
    void putStoresTheLanguageOnlyForTheCaller() throws Exception {
        mockMvc.perform(as(user, language("{\"language\":\"en\"}"))).andExpect(status().isNoContent());
        mockMvc.perform(as(user, get("/auth/me"))).andExpect(jsonPath("$.language").value("en"));
        mockMvc.perform(as(other, get("/auth/me"))).andExpect(jsonPath("$.language").value("pt"));
        mockMvc.perform(as(user, language("{\"language\":\"pt\"}"))).andExpect(status().isNoContent());
        mockMvc.perform(as(user, get("/auth/me"))).andExpect(jsonPath("$.language").value("pt"));
    }

    @Test
    void invalidValueIsBadRequestInTheRequestLanguage() throws Exception {
        for (String body : new String[] {"{\"language\":\"fr\"}", "{}", "{\"language\":null}", "{\"language\":\"EN\"}"}) {
            mockMvc.perform(as(user, language(body))).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("Idioma inválido."));
        }
        mockMvc.perform(as(user, language("{\"language\":\"fr\"}")).header("Accept-Language", "en"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("Invalid language."));
        mockMvc.perform(as(user, get("/auth/me"))).andExpect(jsonPath("$.language").value("pt"));
    }

    @Test
    void putWithoutSessionIsUnauthorized() throws Exception {
        mockMvc.perform(language("{\"language\":\"en\"}")).andExpect(status().isUnauthorized());
    }

    @Test
    void errorsFollowTheRequestLanguageAndKeepTheCode() throws Exception {
        String body = "{\"email\":\"nobody@lang.test\",\"password\":\"wrong\"}";
        mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error").value("Credenciais inválidas."));
        mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content(body)
                        .header("Accept-Language", "en"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error").value("Invalid credentials."));
        mockMvc.perform(as(user, get("/families/me/calendar/events")).param("from", "x").param("to", "y"))
                .andExpect(jsonPath("$.code").exists());
        mockMvc.perform(as(user, get("/families/me/calendar/connect")).header("Accept-Language", "en"))
                .andExpect(jsonPath("$.code").exists());
    }
}
