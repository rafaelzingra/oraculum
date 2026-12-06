package com.oraculum.backend.federated;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class FederatedAuthIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void cancelledGoogleCallbackDoesNotCreateSession() throws Exception {
        mockMvc.perform(get("/auth/federated/google/callback")
                        .param("error", "access_denied")
                        .param("state", "invalid"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", org.hamcrest.Matchers.containsString("federatedError")))
                .andExpect(header().doesNotExist("Set-Cookie"));
    }

    @Test
    void callbackWithoutStateDoesNotCreateSession() throws Exception {
        mockMvc.perform(get("/auth/federated/google/callback")
                        .param("code", "code-without-state"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", org.hamcrest.Matchers.containsString("federatedError")))
                .andExpect(header().doesNotExist("Set-Cookie"));
    }
}
