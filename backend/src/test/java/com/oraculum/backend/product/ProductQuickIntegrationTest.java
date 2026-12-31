package com.oraculum.backend.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import com.oraculum.backend.receipt.DescriptionNormalizer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/** Feature 088: produto rápido pelo nome (criar, sugerir categoria, completar). */
class ProductQuickIntegrationTest extends CatalogIntegrationSupport {
    @MockitoBean DescriptionNormalizer normalizer;

    @AfterEach
    void resetNormalizer() {
        reset(normalizer);
    }

    int quick(UUID who, String body) throws Exception {
        return mockMvc.perform(as(who, post("/families/me/products/quick")).contentType(MediaType.APPLICATION_JSON)
                .content(body)).andReturn().getResponse().getStatus();
    }

    String quickId(UUID who, String name) throws Exception {
        String body = mockMvc.perform(as(who, post("/families/me/products/quick")).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"" + name + "\"}")).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("id").asString();
    }

    @Test
    void createsProvisionalThenReusesByNameKey() throws Exception {
        mockMvc.perform(as(user, post("/families/me/products/quick")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"  Pão Francês \"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.provisional").value(true))
                .andExpect(jsonPath("$.unit").value("unidade")).andExpect(jsonPath("$.category").value("other"))
                .andExpect(jsonPath("$.name").value("Pão Francês"));
        mockMvc.perform(as(user, post("/families/me/products/quick")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"pao FRANCES\",\"category\":\"bakery\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Pão Francês"))
                .andExpect(jsonPath("$.category").value("other"));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM product WHERE family_id = ?", Integer.class, family));
        // outra família não vê nem reaproveita
        assertEquals(201, quick(otherUser, "{\"name\":\"Pão Francês\"}"));
        mockMvc.perform(as(user, get("/families/me/products"))).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void rejectsInvalidBodies() throws Exception {
        assertEquals(400, quick(user, "{}"));
        assertEquals(400, quick(user, "{\"name\":1}"));
        assertEquals(400, quick(user, "{\"name\":\"Tomate\",\"unit\":\"litro\"}"));
        assertEquals(400, quick(user, "{\"name\":\"a\"}"));
        assertEquals(400, quick(user, "{\"name\":\"Tomate\",\"category\":\"Food\"}"));
        mockMvc.perform(post("/families/me/products/quick").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Tomate\"}")).andExpect(status().isForbidden());
    }

    @Test
    void concurrentCallsWithTheSameNameCreateOneProduct() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        Callable<String> call = () -> {
            start.await();
            var result = mockMvc.perform(as(user, post("/families/me/products/quick"))
                    .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Tomate\"}")).andReturn().getResponse();
            return result.getStatus() + ":" + json.readTree(result.getContentAsString()).get("id").asString();
        };
        Future<String> a = pool.submit(call);
        Future<String> b = pool.submit(call);
        start.countDown();
        String first = a.get();
        String second = b.get();
        pool.shutdown();
        assertEquals(List.of("200", "201"), List.of(first.split(":")[0], second.split(":")[0]).stream().sorted().toList());
        assertEquals(first.split(":")[1], second.split(":")[1]);
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM product WHERE family_id = ?", Integer.class, family));
    }

    @Test
    void suggestCategoryAppliesOnceAndIsolatesFamilies() throws Exception {
        String id = quickId(user, "Tomate");
        when(normalizer.normalize(any(), any())).thenReturn(Map.of("TOMATE",
                new DescriptionNormalizer.Normalized("Tomate", "produce")));
        mockMvc.perform(as(otherUser, post("/families/me/products/" + id + "/suggest-category")))
                .andExpect(status().isNotFound());
        mockMvc.perform(as(user, post("/families/me/products/" + id + "/suggest-category")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.category").value("produce"))
                .andExpect(jsonPath("$.provisional").value(true));
        mockMvc.perform(as(user, post("/families/me/products/" + id + "/suggest-category"))).andExpect(status().isOk());
        verify(normalizer, times(1)).normalize(any(), any());
        mockMvc.perform(as(user, post("/families/me/products/not-a-uuid/suggest-category")))
                .andExpect(status().isNotFound());
    }

    @Test
    void failedAiLeavesProductAndSpendsTheOnlyTry() throws Exception {
        String id = quickId(user, "Tomate");
        when(normalizer.normalize(any(), any())).thenReturn(Map.of());
        mockMvc.perform(as(user, post("/families/me/products/" + id + "/suggest-category")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.category").value("other"));
        mockMvc.perform(as(user, post("/families/me/products/" + id + "/suggest-category"))).andExpect(status().isOk());
        verify(normalizer, times(1)).normalize(any(), any());
    }

    @Test
    void completeFixesProvisionalOnlyAndAcceptsEqualValues() throws Exception {
        String id = quickId(user, "Tomate");
        mockMvc.perform(as(otherUser, post("/families/me/products/" + id + "/complete"))
                .contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isNotFound());
        mockMvc.perform(as(user, post("/families/me/products/" + id + "/complete"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"unit\":\"pacote\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(user, post("/families/me/products/" + id + "/complete"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"unit\":\"unidade\",\"category\":\"other\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.provisional").value(false));
        mockMvc.perform(as(user, post("/families/me/products/" + id + "/complete"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"unit\":\"quilograma\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.unit").value("unidade"));
    }

    @Test
    void completeAppliesFieldsAndUpdateTurnsOffTheMark() throws Exception {
        String id = quickId(user, "Tomate");
        mockMvc.perform(as(user, post("/families/me/products/" + id + "/complete"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"unit\":\"quilograma\",\"category\":\"produce\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.unit").value("quilograma"))
                .andExpect(jsonPath("$.category").value("produce")).andExpect(jsonPath("$.provisional").value(false));
        String other = quickId(user, "Alface");
        mockMvc.perform(as(user, org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/families/me/products/" + other)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Alface\",\"category\":\"produce\",\"unit\":\"unidade\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.provisional").value(false));
        assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM product WHERE family_id = ? AND provisional",
                Integer.class, family));
    }
}
