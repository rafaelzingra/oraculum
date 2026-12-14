package com.oraculum.backend.billreminder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import com.oraculum.backend.calendar.TestCalendarConfiguration;

@SpringBootTest(properties = "calendar.token-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=")
@AutoConfigureMockMvc
@Import(TestCalendarConfiguration.class)
@Tag("integration")
class BillReminderCreateIntegrationTest extends BillReminderIntegrationSupport {
    private MockHttpServletRequestBuilder create(String json) {
        return post(URL).contentType(MediaType.APPLICATION_JSON).content(json);
    }

    @Test
    void createsATrimmedBill() throws Exception {
        mockMvc.perform(as(user, create("{\"name\":\"  Rent \",\"dueDay\":5}")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.name").value("Rent"))
                .andExpect(jsonPath("$.dueDay").value(5)).andExpect(jsonPath("$.id").isNotEmpty());
        assertEquals(1, billCount(family));
        assertNoGoogleCall();
    }

    @Test
    void invalidBodiesAreBadRequest() throws Exception {
        for (String body : new String[] {
            "{}", "not json", "{\"name\":\"\",\"dueDay\":5}", "{\"name\":\"   \",\"dueDay\":5}",
            "{\"name\":\"" + "x".repeat(101) + "\",\"dueDay\":5}", "{\"name\":\"A\",\"dueDay\":0}",
            "{\"name\":\"A\",\"dueDay\":32}", "{\"name\":\"A\"}", "{\"dueDay\":5}", "{\"name\":\"A\",\"dueDay\":\"x\"}"
        }) {
            mockMvc.perform(as(user, create(body))).andExpect(status().isBadRequest());
        }
        mockMvc.perform(as(user, post(URL))).andExpect(status().isBadRequest());
        assertEquals(0, billCount(family));
    }

    @Test
    void acceptsBoundaryValues() throws Exception {
        mockMvc.perform(as(user, create("{\"name\":\"" + "x".repeat(100) + "\",\"dueDay\":31}")))
                .andExpect(status().isCreated());
        mockMvc.perform(as(user, create("{\"name\":\"A\",\"dueDay\":1}"))).andExpect(status().isCreated());
    }

    @Test
    void hundredAndFirstIsConflict() throws Exception {
        for (int i = 0; i < 100; i++) {
            addBill(family, "Bill " + i, 1 + i % 31);
        }
        mockMvc.perform(as(user, create("{\"name\":\"One more\",\"dueDay\":3}")))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("BILL_LIMIT_REACHED"));
        assertEquals(100, billCount(family));
        mockMvc.perform(as(otherUser, create("{\"name\":\"Mine\",\"dueDay\":3}"))).andExpect(status().isCreated());
    }

    @Test
    void concurrentCreationsNeverPassTheLimit() throws Exception {
        for (int i = 0; i < 50; i++) {
            addBill(family, "Bill " + i, 1 + i % 31);
        }
        ExecutorService pool = Executors.newFixedThreadPool(16);
        try {
            List<Future<Integer>> results = new ArrayList<>();
            for (int i = 0; i < 100; i++) {
                String body = "{\"name\":\"Race " + i + "\",\"dueDay\":7}";
                Callable<Integer> call = () -> mockMvc.perform(as(user, create(body))).andReturn().getResponse()
                        .getStatus();
                results.add(pool.submit(call));
            }
            int created = 0;
            int conflicts = 0;
            for (Future<Integer> result : results) {
                int code = result.get();
                if (code == 201) {
                    created++;
                } else if (code == 409) {
                    conflicts++;
                }
            }
            assertEquals(50, created);
            assertEquals(50, conflicts);
        } finally {
            pool.shutdownNow();
        }
        assertEquals(100, billCount(family));
    }

    @Test
    void listsOrderedByDueDayAndNameOnlyForTheOwnFamily() throws Exception {
        addBill(family, "Water", 10);
        addBill(family, "Internet", 10);
        addBill(family, "Rent", 5);
        addBill(otherFamily, "Secret", 1);
        mockMvc.perform(as(user, get(URL))).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].name").value("Rent")).andExpect(jsonPath("$[1].name").value("Internet"))
                .andExpect(jsonPath("$[2].name").value("Water")).andExpect(jsonPath("$[2].dueDay").value(10));
        mockMvc.perform(as(otherUser, get(URL))).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Secret"));
        assertNoGoogleCall();
    }

    @Test
    void withoutCookieIsRejected() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isForbidden());
        mockMvc.perform(create("{\"name\":\"A\",\"dueDay\":5}")).andExpect(status().isForbidden());
    }

    @Test
    void unlistedMethodsAndPathsAreDenied() throws Exception {
        String id = addBill(family, "Rent", 5).toString();
        mockMvc.perform(as(user, patch(URL + "/" + id).contentType(MediaType.APPLICATION_JSON).content("{}")))
                .andExpect(status().isForbidden());
        mockMvc.perform(as(user, put(URL).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"A\",\"dueDay\":5}"))).andExpect(status().isForbidden());
        mockMvc.perform(as(user, get(URL + "/" + id))).andExpect(status().isForbidden());
        mockMvc.perform(as(user, delete(URL))).andExpect(status().isForbidden());
        mockMvc.perform(as(user, get(URL + "/a/b"))).andExpect(status().isForbidden());
        assertEquals(1, billCount(family));
    }
}
