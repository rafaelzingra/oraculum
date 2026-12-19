package com.oraculum.backend.security;

import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/** Feature 056, item 6: a API é same-origin pelo CloudFront; o backend não responde com {@code Access-Control-*}. */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class CorsIntegrationTest {
    @Autowired private MockMvc mockMvc;

    @Test
    void thirdPartyOriginGetsNoCorsHeaders() throws Exception {
        for (String path : new String[] {"/actuator/health", "/auth/me", "/families/me"}) {
            MvcResult result = mockMvc.perform(get(path).header("Origin", "https://evil.example")).andReturn();
            assertNull(result.getResponse().getHeader("Access-Control-Allow-Origin"), path);
            assertNull(result.getResponse().getHeader("Access-Control-Allow-Credentials"), path);
        }
    }

    @Test
    void preflightFromThirdPartyOriginIsNotApproved() throws Exception {
        MvcResult result = mockMvc.perform(options("/families/me/products")
                .header("Origin", "https://evil.example")
                .header("Access-Control-Request-Method", "POST")).andReturn();
        assertNull(result.getResponse().getHeader("Access-Control-Allow-Origin"));
        assertNull(result.getResponse().getHeader("Access-Control-Allow-Methods"));
    }
}
