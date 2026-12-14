package com.oraculum.backend.calendar;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@SpringBootTest(properties = "calendar.token-key=")
@AutoConfigureMockMvc
@Import(TestCalendarConfiguration.class)
@Tag("integration")
class CalendarNotConfiguredIntegrationTest extends CalendarIntegrationSupport {
    @Test
    void connectWithoutTokenKeyIsServiceUnavailable() throws Exception {
        mockMvc.perform(as(user, get(URL + "/connect"))).andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("CALENDAR_NOT_CONFIGURED"));
    }
}
