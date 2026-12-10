package com.oraculum.backend.member;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class FamilyMemberIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void listMembersRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/families/me/members"))
                .andExpect(status().isForbidden());
    }

    @Test
    void createMemberRequiresAuthentication() throws Exception {
        mockMvc.perform(post("/families/me/members")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Ana Silva\"}"))
                .andExpect(status().isForbidden());
    }
}
