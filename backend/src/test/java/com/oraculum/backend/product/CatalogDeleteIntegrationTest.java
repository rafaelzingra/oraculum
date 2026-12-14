package com.oraculum.backend.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.reset;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

/** Feature 019: exclusão de produto e mercado (US4, Grill Q3). */
class CatalogDeleteIntegrationTest extends CatalogIntegrationSupport {
    @MockitoSpyBean ProductRepository productRepository;
    @Autowired ProductService productService;

    @AfterEach
    void resetSpy() {
        reset(productRepository);
    }

    ResultActions deleteProduct(UUID who, String id) throws Exception {
        return mockMvc.perform(as(who, delete("/families/me/products/" + id)));
    }

    ResultActions deleteStore(UUID who, String id) throws Exception {
        return mockMvc.perform(as(who, delete("/families/me/stores/" + id)));
    }

    int count(String sql, Object... args) {
        return jdbc.queryForObject(sql, Integer.class, args);
    }

    @Test
    void deletesAnUnusedProductWithItsReceiptMappingAndAnUnusedStore() throws Exception {
        String milk = product(user, "Milk", "dairy_eggs_deli", "litro");
        jdbc.update("INSERT INTO receipt_description_mapping (family_id, normalized_description, product_id) VALUES (?, ?, ?::uuid)",
                family, "LEITE INTEGRAL", milk);
        String market = store(user, "Market");

        deleteProduct(user, milk).andExpect(status().isNoContent());
        deleteStore(user, market).andExpect(status().isNoContent());
        assertEquals(0, count("SELECT count(*) FROM product WHERE id = ?::uuid", milk));
        assertEquals(0, count("SELECT count(*) FROM receipt_description_mapping WHERE family_id = ?", family));
        assertEquals(0, count("SELECT count(*) FROM store WHERE id = ?::uuid", market));
        deleteProduct(user, milk).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        deleteStore(user, market).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void refusesAProductInUseSayingWhere() throws Exception {
        String market = store(user, "Market");
        String bought = product(user, "Bought", "other", "unidade");
        purchase(market, bought);
        purchase(market, bought);
        deleteProduct(user, bought).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IN_USE"))
                .andExpect(jsonPath("$.usage.purchases").value(2))
                .andExpect(jsonPath("$.usage.pantry").doesNotExist())
                .andExpect(jsonPath("$.usage.shoppingList").value(false));

        String listed = product(user, "Listed", "other", "unidade");
        listItem(listed);
        deleteProduct(user, listed).andExpect(status().isConflict())
                .andExpect(jsonPath("$.usage.shoppingList").value(true)).andExpect(jsonPath("$.usage.purchases").value(0));

        String everywhere = product(user, "Everywhere", "other", "unidade");
        purchase(market, everywhere);
        listItem(everywhere);
        deleteProduct(user, everywhere).andExpect(status().isConflict())
                .andExpect(jsonPath("$.usage.purchases").value(1))
                .andExpect(jsonPath("$.usage.shoppingList").value(true));

        assertEquals(3, count("SELECT count(*) FROM product WHERE family_id = ?", family));
    }

    @Test
    void refusesAStoreInUseWithThePurchaseCount() throws Exception {
        String market = store(user, "Market");
        String rice = product(user, "Rice", "pantry_staples", "unidade");
        purchase(market, rice);
        purchase(market, rice);
        purchase(market, rice);
        deleteStore(user, market).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IN_USE"))
                .andExpect(jsonPath("$.usage.purchases").value(3))
                .andExpect(jsonPath("$.usage.pantry").doesNotExist());
        assertEquals(1, count("SELECT count(*) FROM store WHERE id = ?::uuid", market));
    }

    @Test
    void otherFamiliesAndMalformedIdsGetTheSameNotFound() throws Exception {
        String foreignProduct = product(otherUser, "Secret", "other", "litro");
        String foreignStore = store(otherUser, "Secret market");
        String expected = null;
        for (String id : List.of(foreignProduct, UUID.randomUUID().toString(), "not-a-uuid")) {
            String body = deleteProduct(user, id).andExpect(status().isNotFound()).andReturn().getResponse().getContentAsString();
            if (expected == null) expected = body;
            assertEquals(expected, body);
        }
        for (String id : List.of(foreignStore, UUID.randomUUID().toString(), "not-a-uuid")) {
            deleteStore(user, id).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        }
        assertEquals(1, count("SELECT count(*) FROM product WHERE id = ?::uuid", foreignProduct));
        assertEquals(1, count("SELECT count(*) FROM store WHERE id = ?::uuid", foreignStore));
    }

    @Test
    void requiresSessionAndNoParameters() throws Exception {
        String milk = product(user, "Milk", "other", "litro");
        mockMvc.perform(delete("/families/me/products/" + milk)).andExpect(status().isForbidden());
        mockMvc.perform(delete("/families/me/stores/" + UUID.randomUUID())).andExpect(status().isForbidden());
        mockMvc.perform(as(user, delete("/families/me/products/" + milk)).param("x", "1")).andExpect(status().isBadRequest());
        mockMvc.perform(as(user, delete("/families/me/products/" + milk)).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        assertEquals(1, count("SELECT count(*) FROM product WHERE id = ?::uuid", milk));
    }

    /** Uso criado entre a contagem e o DELETE: a FK recusa e a recontagem roda fora da transação abortada. */
    @Test
    void aUseCreatedAfterTheCheckIsCaughtByTheForeignKey() throws Exception {
        String milk = product(user, "Milk", "other", "litro");
        listItem(milk);
        doReturn(Map.of()).doCallRealMethod().when(productRepository).usage(any(), any());
        deleteProduct(user, milk).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IN_USE"))
                .andExpect(jsonPath("$.usage.shoppingList").value(true));
        assertEquals(1, count("SELECT count(*) FROM product WHERE id = ?::uuid", milk));
    }

}
