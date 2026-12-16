package com.oraculum.backend.productphoto;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** Feature 041, T004: photoUrl e photoPending nas respostas que trazem produto, sem vazar entre famílias. */
class ProductPhotoResponsesIntegrationTest extends ProductPhotoIntegrationSupport {
    private static final String URL = "https://images.openfoodfacts.org/photo/7/p_150.jpg";

    private void found(UUID family, UUID product) {
        jdbc.update("UPDATE product_photo SET status = 'FOUND', photo_url = ?, photographer = 'Ann',"
                + " photographer_url = 'https://world.openfoodfacts.org/users/ann-1/', source_url = 'https://world.openfoodfacts.org/photos/7/'"
                + " WHERE family_id = ? AND product_id = ?", URL, family, product);
    }

    @Test
    void productListShowsPendingFoundAndMissingRowWithoutLeakingAcrossFamilies() throws Exception {
        UUID pending = product(user, "Rice");
        UUID withPhoto = product(user, "Beans");
        UUID theirs = product(otherUser, "Milk");
        found(family, withPhoto);
        UUID noRow = UUID.randomUUID();
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, 'Salt', 'other', 'unidade')",
                noRow, family);
        found(otherFamily, theirs);

        mockMvc.perform(as(user, get("/families/me/products"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[?(@.id=='" + pending + "')].photoPending").value(true))
                .andExpect(jsonPath("$[?(@.id=='" + pending + "')].photoUrl").value((Object) null))
                .andExpect(jsonPath("$[?(@.id=='" + withPhoto + "')].photoUrl").value(URL))
                .andExpect(jsonPath("$[?(@.id=='" + withPhoto + "')].photoPending").value(false))
                .andExpect(jsonPath("$[?(@.id=='" + withPhoto + "')].photographer").value("Ann"))
                .andExpect(jsonPath("$[?(@.id=='" + withPhoto + "')].photographerUrl").value("https://world.openfoodfacts.org/users/ann-1/"))
                .andExpect(jsonPath("$[?(@.id=='" + noRow + "')].photoUrl").value((Object) null))
                .andExpect(jsonPath("$[?(@.id=='" + noRow + "')].photoPending").value(false));
        mockMvc.perform(as(otherUser, get("/families/me/products"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].photoUrl").value(URL));
    }

    @Test
    void renamingKeepsThePhotoInTheResponse() throws Exception {
        UUID rice = product(user, "Rice");
        found(family, rice);

        mockMvc.perform(as(user, put("/families/me/products/" + rice)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Brown rice\",\"category\":\"other\",\"unit\":\"unidade\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Brown rice"))
                .andExpect(jsonPath("$.photoUrl").value(URL));
        mockMvc.perform(as(user, get("/families/me/products"))).andExpect(jsonPath("$[0].photoUrl").value(URL));
    }

    @Test
    void shoppingListAndPantryShowThePhotoOrPending() throws Exception {
        UUID rice = product(user, "Rice");
        UUID beans = product(user, "Beans");
        found(family, rice);
        UUID noRow = UUID.randomUUID();
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, 'Salt', 'other', 'unidade')",
                noRow, family);
        for (UUID id : new UUID[] {rice, beans, noRow}) {
            jdbc.update("INSERT INTO shopping_list_item (id, family_id, product_id) VALUES (?, ?, ?)",
                    UUID.randomUUID(), family, id);
        }
        UUID store = UUID.randomUUID();
        UUID purchase = UUID.randomUUID();
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, 'Shop')", store, family);
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES (?, ?, ?, ?)", purchase,
                family, LocalDate.now().minusDays(3), store);
        int order = 0;
        for (UUID id : new UUID[] {rice, beans}) {
            jdbc.update("INSERT INTO purchase_item (id, family_id, purchase_id, product_id, item_order, unit, quantity,"
                    + " unit_price) VALUES (?, ?, ?, ?, ?, 'unidade', 1, 1)", UUID.randomUUID(), family, purchase, id,
                    order++);
        }

        mockMvc.perform(as(user, get("/families/me/shopping-list"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[?(@.productId=='" + rice + "')].photoUrl").value(URL))
                .andExpect(jsonPath("$[?(@.productId=='" + beans + "')].photoPending").value(true))
                .andExpect(jsonPath("$[?(@.productId=='" + noRow + "')].photoPending").value(false));
        mockMvc.perform(as(user, get("/families/me/pantry"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[?(@.productId=='" + rice + "')].photoUrl").value(URL))
                .andExpect(jsonPath("$[?(@.productId=='" + beans + "')].photoPending").value(true));
        mockMvc.perform(as(otherUser, get("/families/me/shopping-list"))).andExpect(jsonPath("$.length()").value(0));
    }
}
