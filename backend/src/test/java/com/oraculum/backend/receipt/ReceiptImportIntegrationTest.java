package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.mockito.ArgumentCaptor;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestSefazConfiguration.class)
@Tag("integration")
class ReceiptImportIntegrationTest {
    private static final String KEY = SefazStub.KEY;
    private static final SefazStub STUB = TestSefazConfiguration.STUB;
    private static final SefazStub OUTSIDE = TestSefazConfiguration.OUTSIDE;

    @MockitoBean private DescriptionNormalizer normalizer;
    @org.springframework.test.context.bean.override.mockito.MockitoSpyBean
    private com.oraculum.backend.purchase.PurchaseRepository purchaseSpy;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    private UUID user;
    private UUID otherUser;
    private UUID family;
    private UUID otherFamily;
    private UUID store;
    private UUID rice;
    private UUID beans;

    @BeforeEach
    void setUp() {
        reset(normalizer);
        STUB.reset();
        OUTSIDE.reset();
        STUB.respondHtml(SefazStub.PAGE_PATH, SefazStub.fixture());
        user = UUID.randomUUID();
        otherUser = UUID.randomUUID();
        family = UUID.randomUUID();
        otherFamily = UUID.randomUUID();
        store = UUID.randomUUID();
        rice = UUID.randomUUID();
        beans = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?), (?, ?)",
                user, user + "@example.test", otherUser, otherUser + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", family, "First", otherFamily, "Second");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?), (?, ?)",
                user, family, otherUser, otherFamily);
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?)", store, family, "Mercado");
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)",
                rice, family, "Arroz", "pantry_staples", "unidade", beans, family, "Feijão", "pantry_staples", "unidade");
        jdbc.update("INSERT INTO shopping_list_item (id, family_id, product_id) VALUES (?, ?, ?)",
                UUID.randomUUID(), family, rice);
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM purchase_item WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM purchase WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM receipt_description_mapping WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM shopping_list_item WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM pantry_adjustment WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM product WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM store WHERE family_id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM user_family WHERE user_id IN (?, ?)", user, otherUser);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", family, otherFamily);
        jdbc.update("DELETE FROM app_user WHERE id IN (?, ?)", user, otherUser);
    }

    @Test
    void draftCarriesTheReceiptTotalOrTheSumOfAllItems() throws Exception {
        draft(user, STUB.qr()).andExpect(status().isOk()).andExpect(jsonPath("$.receiptTotal").value("1094.10"))
                .andExpect(jsonPath("$.totalSource").value("receipt")).andExpect(jsonPath("$.completable").value(false));
        String page = new String(SefazStub.fixture(), java.nio.charset.StandardCharsets.UTF_8);
        STUB.respondHtml(SefazStub.PAGE_PATH, page.replace("1.094,10", "1.000,00")
                .getBytes(java.nio.charset.StandardCharsets.UTF_8));
        draft(user, STUB.qr()).andExpect(jsonPath("$.receiptTotal").value("1000.00"))
                .andExpect(jsonPath("$.totalSource").value("receipt"));
        STUB.respondHtml(SefazStub.PAGE_PATH, page.replace("Valor a pagar", "Total")
                .getBytes(java.nio.charset.StandardCharsets.UTF_8));
        draft(user, STUB.qr()).andExpect(jsonPath("$.receiptTotal").value("1094.10"))
                .andExpect(jsonPath("$.totalSource").value("items")).andExpect(jsonPath("$.completable").value(false));
        assertEquals(0, count("purchase"));
    }

    @Test
    void draftIsCompletableOnlyWhileSomePurchaseOfTheKeyHasNoTotal() throws Exception {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id, access_key) VALUES (?, ?, ?, ?, ?)",
                id, family, java.time.LocalDate.of(2026, 12, 12), store, KEY);
        draft(user, STUB.qr()).andExpect(jsonPath("$.alreadyImported").value(true))
                .andExpect(jsonPath("$.completable").value(true));
        draft(otherUser, STUB.qr()).andExpect(jsonPath("$.completable").value(false));
        jdbc.update("UPDATE purchase SET receipt_total = 10 WHERE id = ?", id);
        draft(user, STUB.qr()).andExpect(jsonPath("$.alreadyImported").value(true))
                .andExpect(jsonPath("$.completable").value(false));
    }

    @Test
    void buildsTheDraftWithoutPersistingAnything() throws Exception {
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.accessKey").value(KEY))
                .andExpect(jsonPath("$.issueDate").value("2026-12-12"))
                .andExpect(jsonPath("$.issuerName").value("MERCADO EXEMPLO LTDA"))
                .andExpect(jsonPath("$.alreadyImported").value(false))
                .andExpect(jsonPath("$.items.length()").value(4))
                .andExpect(jsonPath("$.items[1].description").value("BANANA PRATA KG"))
                .andExpect(jsonPath("$.items[1].quantity").value("1.2345"))
                .andExpect(jsonPath("$.items[1].unit").value("KG"))
                .andExpect(jsonPath("$.items[1].unitPrice").value("5.99"))
                .andExpect(jsonPath("$.items[0].suggestedProduct.id").value(rice.toString()))
                .andExpect(jsonPath("$.items[0].gtin").value("07890000000017"))
                .andExpect(jsonPath("$.items[0].matchSource").value("similarity"))
                .andExpect(jsonPath("$.items[1].suggestedProduct").isEmpty())
                .andExpect(jsonPath("$.items[1].matchSource").isEmpty())
                .andExpect(jsonPath("$.items[1].gtin").isEmpty())
                .andExpect(jsonPath("$.items[2].gtin").value("07890000000031"));
        assertEquals(0, count("purchase"));
        assertEquals(0, count("receipt_description_mapping"));
        assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM store WHERE family_id = ? AND id <> ?",
                Integer.class, family, store));
    }

    private static final String SAME_CNPJ = "35261212345678000195650010000009991999999990";
    private static final String SAME_ROOT = "35261212345678000276650010000009991999999991";

    private UUID newStore(UUID owner, String name) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?)", id, owner, name);
        return id;
    }

    private void purchase(UUID owner, UUID storeId, String date, String key) {
        jdbc.update("INSERT INTO purchase (id, family_id, purchase_date, store_id, access_key) VALUES (?, ?, ?::date, ?, ?)",
                UUID.randomUUID(), owner, date, storeId, key);
    }

    @Test
    void suggestsNoStoreWithoutImportedPurchases() throws Exception {
        purchase(family, store, "2026-01-01", null);
        draft(user, STUB.qr()).andExpect(status().isOk()).andExpect(jsonPath("$.suggestedStore").isEmpty());
    }

    @Test
    void suggestsTheStoreOfAnOlderPurchaseWithTheSameCnpj() throws Exception {
        purchase(family, store, "2020-01-01", SAME_CNPJ);
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.suggestedStore.id").value(store.toString()))
                .andExpect(jsonPath("$.suggestedStore.name").value("Mercado"))
                .andExpect(jsonPath("$.suggestedStore.*").value(org.hamcrest.Matchers.hasSize(2)));
    }

    @Test
    void suggestsTheStoreOfTheMostRecentPurchaseAndTheCurrentStoreName() throws Exception {
        UUID other = newStore(family, "Outro");
        purchase(family, store, "2026-01-01", SAME_CNPJ);
        purchase(family, other, "2026-03-01", SAME_CNPJ);
        jdbc.update("UPDATE store SET name = 'Renomeado' WHERE id = ?", other);
        draft(user, STUB.qr()).andExpect(jsonPath("$.suggestedStore.id").value(other.toString()))
                .andExpect(jsonPath("$.suggestedStore.name").value("Renomeado"));
    }

    @Test
    void ignoresManualPurchasesAndOtherFamilies() throws Exception {
        UUID foreign = newStore(otherFamily, "Alheio");
        purchase(otherFamily, foreign, "2026-02-01", SAME_CNPJ);
        purchase(family, store, "2026-02-01", null);
        draft(user, STUB.qr()).andExpect(jsonPath("$.suggestedStore").isEmpty());
    }

    @Test
    void suggestsTheNetworkStoreOnlyWhenThereIsOne() throws Exception {
        purchase(family, store, "2026-01-01", SAME_ROOT);
        draft(user, STUB.qr()).andExpect(jsonPath("$.suggestedStore.id").value(store.toString()));
        purchase(family, newStore(family, "Filial"), "2026-01-02", SAME_ROOT);
        draft(user, STUB.qr()).andExpect(jsonPath("$.suggestedStore").isEmpty());
    }

    @Test
    void exactCnpjBeatsTheNetwork() throws Exception {
        UUID exact = newStore(family, "Exato");
        purchase(family, store, "2026-05-01", SAME_ROOT);
        purchase(family, newStore(family, "Filial"), "2026-06-01", SAME_ROOT);
        purchase(family, exact, "2026-01-01", SAME_CNPJ);
        draft(user, STUB.qr()).andExpect(jsonPath("$.suggestedStore.id").value(exact.toString()));
    }

    @Test
    void aFailureFindingTheStoreLeavesTheDraftWithoutSuggestion() throws Exception {
        purchase(family, store, "2026-01-01", SAME_CNPJ);
        org.mockito.Mockito.doThrow(new IllegalStateException("boom")).when(purchaseSpy).findStoreByCnpj(any(), any());
        draft(user, STUB.qr()).andExpect(status().isOk()).andExpect(jsonPath("$.suggestedStore").isEmpty())
                .andExpect(jsonPath("$.items.length()").value(4));
    }

    @Test
    void suggestedProductHasOnlyIdNameCategoryAndUnit() throws Exception {
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].suggestedProduct.name").exists())
                .andExpect(jsonPath("$.items[0].suggestedProduct.*").value(org.hamcrest.Matchers.hasSize(4)));
    }

    @Test
    void confirmsAnImportedPurchaseAndRemembersItForTheSameFamilyOnly() throws Exception {
        confirm(user, "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"accessKey\":\"" + KEY + "\",\"items\":["
                + item(rice, "1", "24.90", "ARROZ TIPO 1 5KG") + "," + item(beans, "2", "18.45", "cafe  torrado 500g") + "]}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.items.length()").value(2));
        assertEquals(KEY, jdbc.queryForObject("SELECT access_key FROM purchase WHERE family_id = ?", String.class, family));
        assertEquals(2, count("receipt_description_mapping"));
        assertEquals(0, count("shopping_list_item"));
        assertEquals(0, count("pantry_adjustment"));

        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.alreadyImported").value(true))
                .andExpect(jsonPath("$.items[0].suggestedProduct.id").value(rice.toString()))
                .andExpect(jsonPath("$.items[0].suggestedProduct.unit").value("unidade"))
                .andExpect(jsonPath("$.items[2].suggestedProduct.id").value(beans.toString()))
                .andExpect(jsonPath("$.items[3].suggestedProduct.id").value(rice.toString()))
                .andExpect(jsonPath("$.items[1].suggestedProduct").isEmpty());
        draft(otherUser, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.alreadyImported").value(false))
                .andExpect(jsonPath("$.items[0].suggestedProduct").isEmpty());

        confirm(user, "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"accessKey\":\"" + KEY + "\",\"items\":["
                + item(beans, "1", "24.90", "ARROZ TIPO 1 5KG") + "]}").andExpect(status().isCreated());
        assertEquals(2, count("purchase"));
        assertEquals(beans, mapping("ARROZ TIPO 1 5KG"));
    }

    @Test
    void linksByGtinWhenTheDescriptionIsUnknownAndKeepsFamiliesApart() throws Exception {
        jdbc.update("INSERT INTO receipt_gtin_mapping (family_id, gtin, product_id) VALUES (?, ?, ?)",
                family, "07890000000031", beans);
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                UUID.randomUUID(), otherFamily, "Other", "pantry_staples", "unidade");
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[2].suggestedProduct.id").value(beans.toString()))
                .andExpect(jsonPath("$.items[2].matchSource").value("gtin"))
                .andExpect(jsonPath("$.items[2].gtin").value("07890000000031"));
        // A descrição vence o GTIN, e o GTIN continua devolvido para a confirmação associá-lo.
        jdbc.update("INSERT INTO receipt_description_mapping (family_id, normalized_description, product_id) VALUES (?, ?, ?)",
                family, "CAFE TORRADO 500G", rice);
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[2].suggestedProduct.id").value(rice.toString()))
                .andExpect(jsonPath("$.items[2].matchSource").value("description"))
                .andExpect(jsonPath("$.items[2].gtin").value("07890000000031"));
        draft(otherUser, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[2].suggestedProduct").isEmpty())
                .andExpect(jsonPath("$.items[2].matchSource").isEmpty());
    }

    @Test
    void linksBySimilarityOnlyWithASingleCandidateInTheSameFamily() throws Exception {
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].suggestedProduct.id").value(rice.toString()))
                .andExpect(jsonPath("$.items[0].matchSource").value("similarity"))
                .andExpect(jsonPath("$.items[2].suggestedProduct").isEmpty());
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                UUID.randomUUID(), family, "Arroz tipo", "pantry_staples", "unidade");
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].suggestedProduct").isEmpty())
                .andExpect(jsonPath("$.items[0].matchSource").isEmpty());
        draft(otherUser, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].suggestedProduct").isEmpty());
    }

    @Test
    @SuppressWarnings("unchecked")
    void suggestsAGenericNameForPendingItemsWithASingleCall() throws Exception {
        when(normalizer.normalize(any(), any())).thenReturn(Map.of(
                "BANANA PRATA KG", new DescriptionNormalizer.Normalized("Banana", "produce"),
                "CAFE TORRADO 500G", new DescriptionNormalizer.Normalized("Café", null),
                "ARROZ TIPO 1 5KG", new DescriptionNormalizer.Normalized("Arroz", "pantry_staples")));
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[1].aiSuggestion.name").value("Banana"))
                .andExpect(jsonPath("$.items[1].aiSuggestion.category").value("produce"))
                .andExpect(jsonPath("$.items[1].suggestedProduct").isEmpty())
                .andExpect(jsonPath("$.items[1].matchSource").isEmpty())
                .andExpect(jsonPath("$.items[2].aiSuggestion.name").value("Café"))
                .andExpect(jsonPath("$.items[2].aiSuggestion.category").isEmpty())
                .andExpect(jsonPath("$.items[0].aiSuggestion").isEmpty())
                .andExpect(jsonPath("$.items[0].matchSource").value("similarity"))
                .andExpect(jsonPath("$.items[3].aiSuggestion").isEmpty())
                .andExpect(jsonPath("$.items[1].description").value("BANANA PRATA KG"))
                .andExpect(jsonPath("$.items[1].unitPrice").value("5.99"));
        var captor = ArgumentCaptor.forClass(List.class);
        verify(normalizer, times(1)).normalize(captor.capture(), any());
        assertEquals(List.of("BANANA PRATA KG", "CAFE TORRADO 500G"), captor.getValue());
        assertEquals(0, count("purchase"));
    }

    @Test
    void linksToAnExistingProductWhenTheAiNameMatchesIt() throws Exception {
        UUID banana = UUID.randomUUID();
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)",
                banana, family, "Frúta", "produce", "quilograma",
                UUID.randomUUID(), otherFamily, "Café", "pantry_staples", "unidade");
        when(normalizer.normalize(any(), any())).thenReturn(Map.of(
                "BANANA PRATA KG", new DescriptionNormalizer.Normalized(" fruta ", "produce"),
                "CAFE TORRADO 500G", new DescriptionNormalizer.Normalized("Café", "pantry_staples")));
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[1].suggestedProduct.id").value(banana.toString()))
                .andExpect(jsonPath("$.items[1].matchSource").value("ai"))
                .andExpect(jsonPath("$.items[1].aiSuggestion").isEmpty())
                .andExpect(jsonPath("$.items[2].suggestedProduct").isEmpty())
                .andExpect(jsonPath("$.items[2].aiSuggestion.name").value("Café"));
    }

    private void respondWithDescriptions(String second, String third) {
        String html = new String(SefazStub.fixture(), StandardCharsets.UTF_8)
                .replace("BANANA PRATA KG", second).replace("CAFE   TORRADO 500G", third);
        STUB.respondHtml(SefazStub.PAGE_PATH, html.getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void chickenCutsGetTheGenericNameEvenWithoutTheAi() throws Exception {
        respondWithDescriptions("PEITO FRANGO KG", "ASA DE FRANGO");
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[1].genericName").value("Frango"))
                .andExpect(jsonPath("$.items[1].genericCategory").value("meat_seafood"))
                .andExpect(jsonPath("$.items[2].genericName").value("Frango"))
                .andExpect(jsonPath("$.items[2].genericCategory").value("meat_seafood"))
                .andExpect(jsonPath("$.items[1].aiSuggestion").isEmpty())
                .andExpect(jsonPath("$.items[0].genericName").isEmpty())
                .andExpect(jsonPath("$.items[0].genericCategory").isEmpty())
                .andExpect(jsonPath("$.items[0].suggestedProduct.id").value(rice.toString()));
    }

    @Test
    void theAiNameIsCorrectedByTheLocalRule() throws Exception {
        respondWithDescriptions("PACK REFRIGERANTE 12X350ML", "ASINHA CONG");
        when(normalizer.normalize(any(), any())).thenReturn(Map.of(
                "PACK REFRIGERANTE 12X350ML", new DescriptionNormalizer.Normalized("Pack de refrigerante", "beverages"),
                "ASINHA CONG", new DescriptionNormalizer.Normalized("Asinha de frango", null)));
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[1].aiSuggestion.name").value("Refrigerante"))
                .andExpect(jsonPath("$.items[1].aiSuggestion.category").value("beverages"))
                .andExpect(jsonPath("$.items[1].genericName").value("Refrigerante"))
                .andExpect(jsonPath("$.items[1].genericCategory").isEmpty())
                .andExpect(jsonPath("$.items[2].aiSuggestion.name").value("Frango"))
                .andExpect(jsonPath("$.items[2].aiSuggestion.category").value("meat_seafood"));
    }

    @Test
    void anExcludedDescriptionDiscardsAGenericAiName() throws Exception {
        respondWithDescriptions("CALDO DE FRANGO KNORR", "FARDO");
        when(normalizer.normalize(any(), any())).thenReturn(Map.of(
                "CALDO DE FRANGO KNORR", new DescriptionNormalizer.Normalized("Frango", "meat_seafood"),
                "FARDO", new DescriptionNormalizer.Normalized("Pack", "other")));
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[1].aiSuggestion").isEmpty())
                .andExpect(jsonPath("$.items[1].genericName").value("Caldo de frango knorr"))
                .andExpect(jsonPath("$.items[1].genericCategory").isEmpty())
                .andExpect(jsonPath("$.items[2].aiSuggestion").isEmpty())
                .andExpect(jsonPath("$.items[2].genericName").isEmpty());
    }

    @Test
    void aLinkedItemHasNoGenericName() throws Exception {
        UUID chicken = UUID.randomUUID();
        jdbc.update("INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)",
                chicken, family, "Frango", "meat_seafood", "quilograma");
        respondWithDescriptions("PEITO FRANGO KG", "CAFE TORRADO 500G");
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[1].suggestedProduct.id").value(chicken.toString()))
                .andExpect(jsonPath("$.items[1].genericName").isEmpty())
                .andExpect(jsonPath("$.items[1].genericCategory").isEmpty());
    }

    @Test
    void anAiFailureLeavesTheDraftAsInTheMatchingFeature() throws Exception {
        when(normalizer.normalize(any(), any())).thenThrow(new IllegalStateException("boom"));
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[1].aiSuggestion").isEmpty())
                .andExpect(jsonPath("$.items[1].suggestedProduct").isEmpty())
                .andExpect(jsonPath("$.items[0].matchSource").value("similarity"));
        org.mockito.Mockito.doReturn(Map.of()).when(normalizer).normalize(any(), any());
        draft(user, STUB.qr()).andExpect(status().isOk()).andExpect(jsonPath("$.items[2].aiSuggestion").isEmpty());
    }

    @Test
    void doesNotCallTheAiWhenEveryItemIsAlreadyLinked() throws Exception {
        jdbc.update("INSERT INTO receipt_description_mapping (family_id, normalized_description, product_id)"
                + " VALUES (?, ?, ?), (?, ?, ?)", family, "BANANA PRATA KG", rice, family, "CAFE TORRADO 500G", beans);
        draft(user, STUB.qr()).andExpect(status().isOk());
        verify(normalizer, never()).normalize(any(), any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void aConfirmedDescriptionDoesNotGoBackToTheAi() throws Exception {
        when(normalizer.normalize(any(), any())).thenReturn(Map.of(
                "BANANA PRATA KG", new DescriptionNormalizer.Normalized("Banana", "produce")));
        draft(user, STUB.qr()).andExpect(jsonPath("$.items[1].aiSuggestion.name").value("Banana"));
        confirm(user, "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"accessKey\":\"" + KEY + "\",\"items\":["
                + item(beans, "1", "5.99", "BANANA PRATA KG") + "]}").andExpect(status().isCreated());
        reset(normalizer);
        draft(user, STUB.qr()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[1].matchSource").value("description"))
                .andExpect(jsonPath("$.items[1].aiSuggestion").isEmpty());
        var captor = ArgumentCaptor.forClass(List.class);
        verify(normalizer).normalize(captor.capture(), any());
        assertEquals(List.of("CAFE TORRADO 500G"), captor.getValue());
    }

    @Test
    void editingKeepsTheReceiptAndDeletingFreesItForANewImport() throws Exception {
        String response = confirm(user, "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"accessKey\":\"" + KEY
                + "\",\"items\":[" + item(rice, "1", "24.90", "ARROZ TIPO 1 5KG") + "," + item(beans, "2", "18.45", "FEIJAO")
                + "]}").andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = com.jayway.jsonpath.JsonPath.read(response, "$.id");
        mockMvc.perform(put("/families/me/purchases/" + id).cookie(cookie(user)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"2026-12-11\",\"storeId\":\"" + store + "\",\"items\":[{\"productId\":\""
                                + beans + "\",\"quantity\":\"1\",\"unitPrice\":\"9.99\"}]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value("9.99"));
        assertEquals(KEY, jdbc.queryForObject("SELECT access_key FROM purchase WHERE family_id = ?", String.class, family));
        assertEquals(rice, mapping("ARROZ TIPO 1 5KG"));
        assertEquals(beans, mapping("FEIJAO"));
        draft(user, STUB.qr()).andExpect(status().isOk()).andExpect(jsonPath("$.alreadyImported").value(true));

        mockMvc.perform(delete("/families/me/purchases/" + id).cookie(cookie(user))).andExpect(status().isNoContent());
        assertEquals(0, count("purchase"));
        assertEquals(2, count("receipt_description_mapping"));
        assertEquals(2, count("product"));
        assertEquals(1, count("store"));
        assertEquals(0, count("shopping_list_item"));
        draft(user, STUB.qr()).andExpect(status().isOk()).andExpect(jsonPath("$.alreadyImported").value(false))
                .andExpect(jsonPath("$.items[0].suggestedProduct.id").value(rice.toString()));
        confirm(user, "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"accessKey\":\"" + KEY + "\",\"items\":["
                + item(rice, "1", "24.90", "ARROZ TIPO 1 5KG") + "]}").andExpect(status().isCreated());
        assertEquals(1, count("purchase"));
    }

    @Test
    void keepsTheLastLineWhenTheSameDescriptionRepeatsInOnePurchase() throws Exception {
        confirm(user, "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"items\":["
                + item(rice, "1", "1.00", "Arroz  tipo 1") + "," + item(beans, "1", "2.00", " ARROZ TIPO 1 ") + "]}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.items.length()").value(2));
        assertEquals(2, count("purchase_item"));
        assertEquals(1, count("receipt_description_mapping"));
        assertEquals(beans, mapping("ARROZ TIPO 1"));
    }

    @Test
    void createsStoreAndProductsInsideThePurchaseTransaction() throws Exception {
        confirm(user, "{\"date\":\"2026-12-12\",\"newStore\":{\"name\":\"Mercado Exemplo\"},"
                + "\"newProducts\":[{\"key\":\"n1\",\"name\":\"Banana\",\"category\":\"produce\",\"unit\":\"quilograma\"}],"
                + "\"items\":[{\"newProductKey\":\"n1\",\"quantity\":\"1.234\",\"unitPrice\":\"5.99\",\"receiptDescription\":\"BANANA PRATA KG\"},"
                + "{\"newProductKey\":\"n1\",\"quantity\":\"0.5\",\"unitPrice\":\"5.99\"}]}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.store.name").value("Mercado Exemplo"))
                .andExpect(jsonPath("$.items[0].product.name").value("Banana"))
                .andExpect(jsonPath("$.items[0].product.unit").value("quilograma"));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM product WHERE family_id = ? AND name = 'Banana'",
                Integer.class, family));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM store WHERE family_id = ? AND name = 'Mercado Exemplo'",
                Integer.class, family));
        assertEquals(1, count("receipt_description_mapping"));
    }

    @Test
    void rollsBackCreatedRecordsWhenAnyPartIsRejected() throws Exception {
        String newProduct = "\"newProducts\":[{\"key\":\"n1\",\"name\":\"Banana\",\"category\":\"produce\",\"unit\":\"quilograma\"}]";
        for (String body : new String[] {
            "{\"date\":\"2026-12-12\",\"newStore\":{\"name\":\"Novo\"}," + newProduct + ",\"items\":["
                    + "{\"newProductKey\":\"n1\",\"quantity\":\"1\",\"unitPrice\":\"1\",\"receiptDescription\":\"X\"},"
                    + "{\"productId\":\"" + rice + "\",\"quantity\":\"0\",\"unitPrice\":\"1\"}]}",
            "{\"date\":\"2026-12-12\",\"newStore\":{\"name\":\"Novo\"},\"newProducts\":[{\"key\":\"n1\",\"name\":\"B\","
                    + "\"category\":\"produce\",\"unit\":\"quilograma\"}],\"items\":["
                    + "{\"newProductKey\":\"n1\",\"quantity\":\"1\",\"unitPrice\":\"1\",\"receiptDescription\":\"X\"}]}",
            "{\"date\":\"2026-12-12\",\"newStore\":{\"name\":\"Novo\"},\"newProducts\":[{\"key\":\"n1\",\"name\":\"Banana\","
                    + "\"category\":\"Hortifruti\",\"unit\":\"quilograma\"}],\"items\":["
                    + "{\"newProductKey\":\"n1\",\"quantity\":\"1\",\"unitPrice\":\"1\",\"receiptDescription\":\"X\"}]}",
            "{\"date\":\"2026-12-12\",\"newStore\":{\"name\":\"N\"},\"items\":[" + item(rice, "1", "1", "X") + "]}",
            "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"newStore\":{\"name\":\"Novo\"},\"items\":["
                    + item(rice, "1", "1", "X") + "]}",
            "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\"," + newProduct + ",\"items\":["
                    + "{\"productId\":\"" + rice + "\",\"newProductKey\":\"n1\",\"quantity\":\"1\",\"unitPrice\":\"1\"}]}",
            "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\"," + newProduct + ",\"items\":[" + item(rice, "1", "1", "X") + "]}",
            "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"accessKey\":\"123\",\"items\":[" + item(rice, "1", "1", "X") + "]}",
            "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"items\":[" + item(rice, "1", "1", " ") + "]}",
            "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"items\":[" + item(rice, "1", "1", "A".repeat(121)) + "]}",
            "{\"date\":\"2026-12-12\",\"storeId\":\"" + store + "\",\"items\":[" + item(rice, "1.2345", "1", "X") + "]}"}) {
            confirm(user, body).andExpect(status().isBadRequest());
        }
        assertEquals(0, count("purchase"));
        assertEquals(0, count("receipt_description_mapping"));
        assertEquals(2, count("product"));
        assertEquals(1, count("store"));
    }

    @Test
    void reportsUnsupportedReceiptsWithoutContactingOtherHosts() throws Exception {
        OUTSIDE.respondHtml(SefazStub.PAGE_PATH, SefazStub.fixture());
        STUB.redirect("/curto", OUTSIDE.url(SefazStub.PAGE_PATH));
        for (String qr : new String[] {
            OUTSIDE.qr(), STUB.url("/curto") + "?p=" + KEY + "|2|1|1|HASH", "não é um QR de NFC-e",
            STUB.url(SefazStub.PAGE_PATH) + "?p=" + KEY.substring(0, 43) + "0|2|1|1|HASH",
            "https://www.nfce.fazenda.sp.gov.br/NFCeConsultaPublica/Paginas/ConsultaQRCode.aspx?p=" + KEY + "|2|1|1|H"}) {
            draft(user, qr).andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.code").value("RECEIPT_UNSUPPORTED"));
        }
        assertEquals(0, OUTSIDE.hits());
    }

    @Test
    void reportsLookupFailuresDistinctly() throws Exception {
        STUB.respond(SefazStub.PAGE_PATH, new SefazStub.Response(503, "text/html", "x".getBytes(StandardCharsets.UTF_8), null));
        draft(user, STUB.qr()).andExpect(status().isBadGateway()).andExpect(jsonPath("$.code").value("RECEIPT_LOOKUP_FAILED"));
        STUB.respondHtml(SefazStub.PAGE_PATH, "<html><body>Nota não encontrada</body></html>".getBytes(StandardCharsets.UTF_8));
        draft(user, STUB.qr()).andExpect(status().isBadGateway()).andExpect(jsonPath("$.code").value("RECEIPT_LOOKUP_FAILED"));
        assertEquals(0, count("purchase"));
    }

    @Test
    void requiresAuthenticationFamilyAndAStrictBody() throws Exception {
        mockMvc.perform(post("/families/me/receipt-imports").contentType(MediaType.APPLICATION_JSON)
                .content("{\"qrCode\":\"x\"}")).andExpect(status().isForbidden());
        for (String body : new String[] {"{}", "{\"qrCode\":1}", "{\"qrCode\":\"x\",\"familyId\":\"y\"}", "[", "null"}) {
            mockMvc.perform(post("/families/me/receipt-imports").cookie(cookie(user)).contentType(MediaType.APPLICATION_JSON)
                    .content(body)).andExpect(status().isBadRequest());
        }
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", user);
        draft(user, STUB.qr()).andExpect(status().isConflict());
        assertEquals(0, STUB.hits());
    }

    private ResultActions draft(UUID account, String qr) throws Exception {
        String body = "{\"qrCode\":\"" + qr.replace("\\", "\\\\").replace("\"", "\\\"") + "\"}";
        return mockMvc.perform(post("/families/me/receipt-imports").cookie(cookie(account))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions confirm(UUID account, String body) throws Exception {
        return mockMvc.perform(post("/families/me/purchases").cookie(cookie(account))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String item(UUID product, String quantity, String price, String description) {
        return "{\"productId\":\"" + product + "\",\"quantity\":\"" + quantity + "\",\"unitPrice\":\"" + price
                + "\",\"receiptDescription\":\"" + description + "\"}";
    }

    private UUID mapping(String normalized) {
        return jdbc.queryForObject("SELECT product_id FROM receipt_description_mapping WHERE family_id = ?"
                + " AND normalized_description = ?", UUID.class, family, normalized);
    }

    private Cookie cookie(UUID account) {
        return new Cookie("jwt", jwtService.generateToken(account));
    }

    private int count(String table) {
        return jdbc.queryForObject("SELECT count(*) FROM " + table + " WHERE family_id = ?", Integer.class, family);
    }
}
