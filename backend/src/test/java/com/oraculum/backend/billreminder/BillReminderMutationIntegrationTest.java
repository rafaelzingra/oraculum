package com.oraculum.backend.billreminder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.oraculum.backend.calendar.TestCalendarConfiguration;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = "calendar.token-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=")
@AutoConfigureMockMvc
@Import(TestCalendarConfiguration.class)
@Tag("integration")
class BillReminderMutationIntegrationTest extends BillReminderIntegrationSupport {
    private MockHttpServletRequestBuilder update(UUID id, String json) {
        return put(URL + "/" + id).contentType(MediaType.APPLICATION_JSON).content(json);
    }

    @Test
    void updatesNameAndDueDay() throws Exception {
        UUID id = addBill(family, "Rent", 5);
        mockMvc.perform(as(user, update(id, "{\"name\":\" Water \",\"dueDay\":31}"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString())).andExpect(jsonPath("$.name").value("Water"))
                .andExpect(jsonPath("$.dueDay").value(31));
        assertEquals("Water", jdbc.queryForObject("SELECT name FROM bill_reminder WHERE id = ?", String.class, id));
        assertNoGoogleCall();
    }

    @Test
    void invalidUpdateIsBadRequestAndKeepsTheBill() throws Exception {
        UUID id = addBill(family, "Rent", 5);
        for (String body : new String[] {"{}", "not json", "{\"name\":\"\",\"dueDay\":5}",
            "{\"name\":\"A\",\"dueDay\":0}", "{\"name\":\"A\",\"dueDay\":32}"}) {
            mockMvc.perform(as(user, update(id, body))).andExpect(status().isBadRequest());
        }
        assertEquals("Rent", jdbc.queryForObject("SELECT name FROM bill_reminder WHERE id = ?", String.class, id));
    }

    @Test
    void deletesABill() throws Exception {
        UUID id = addBill(family, "Rent", 5);
        mockMvc.perform(as(user, delete(URL + "/" + id))).andExpect(status().isNoContent());
        assertEquals(0, billCount(family));
        mockMvc.perform(as(user, delete(URL + "/" + id))).andExpect(status().isNotFound());
    }

    @Test
    void otherFamilyBillIsNotFoundAndUntouched() throws Exception {
        UUID id = addBill(otherFamily, "Secret", 9);
        mockMvc.perform(as(user, update(id, "{\"name\":\"Hacked\",\"dueDay\":1}"))).andExpect(status().isNotFound());
        mockMvc.perform(as(user, delete(URL + "/" + id))).andExpect(status().isNotFound());
        mockMvc.perform(as(user, update(UUID.randomUUID(), "{\"name\":\"A\",\"dueDay\":1}")))
                .andExpect(status().isNotFound());
        mockMvc.perform(as(user, delete(URL + "/not-a-uuid"))).andExpect(status().isNotFound());
        assertEquals("Secret", jdbc.queryForObject("SELECT name FROM bill_reminder WHERE id = ?", String.class, id));
    }
}
