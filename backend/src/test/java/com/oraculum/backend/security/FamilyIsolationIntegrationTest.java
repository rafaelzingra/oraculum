package com.oraculum.backend.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.regex.Pattern;

import tools.jackson.databind.ObjectMapper;
import com.oraculum.backend.auth.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * Feature 056: a sessão da família A nunca alcança dado da família B. Cada caso usa ids (ou corpos) da B com a
 * sessão da A e espera recusa sem alterar nenhuma linha das duas famílias. O segundo teste falha se um endpoint
 * novo não estiver na lista de casos nem na lista de exclusão.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("integration")
class FamilyIsolationIntegrationTest {
    private static final String MEMBERS = "/families/me/members/{memberId}";
    private static final String SESSION_ONLY = "opera só sobre o usuário ou a família da sessão, sem id de recurso";
    private static final String PUBLIC = "público por desenho (SecurityConfig), sem sessão de família";
    private static final String NO_LOCAL_ID = "o id é do Google e o calendário vem da família da sessão";

    private record Case(String method, String pattern, String kind, String body, int expected) {
        String key() {
            return method + " " + pattern;
        }
    }

    /** Endpoints com id de recurso (ou id no corpo): sessão da A contra ids da B. */
    private static final List<Case> CASES = List.of(
            new Case("PUT", "/families/me/products/{productId}", "product", "{\"name\":\"Hack\",\"category\":\"other\",\"unit\":\"litro\"}", 404),
            new Case("DELETE", "/families/me/products/{productId}", "product", null, 404),
            new Case("POST", "/families/me/products/{productId}/suggest-category", "product", null, 404),
            new Case("POST", "/families/me/products/{productId}/complete", "product", "{}", 404),
            new Case("PUT", "/families/me/stores/{storeId}", "store", "{\"name\":\"Hack\"}", 404),
            new Case("DELETE", "/families/me/stores/{storeId}", "store", null, 404),
            new Case("PUT", "/families/me/purchases/{id}", "purchase",
                    "{\"date\":\"2026-12-12\",\"storeId\":\"<ownStore>\",\"items\":[{\"productId\":\"<ownProduct>\",\"quantity\":\"9\",\"unitPrice\":\"1.00\"}]}", 404),
            new Case("PUT", "/families/me/purchases/{id}", "ownPurchase",
                    "{\"date\":\"2026-12-12\",\"storeId\":\"<store>\",\"items\":[{\"productId\":\"<ownProduct>\",\"quantity\":\"9\",\"unitPrice\":\"1.00\"}]}", 400),
            new Case("PUT", "/families/me/purchases/{id}", "ownPurchase",
                    "{\"date\":\"2026-12-12\",\"storeId\":\"<ownStore>\",\"items\":[{\"productId\":\"<product>\",\"quantity\":\"9\",\"unitPrice\":\"1.00\"}]}", 400),
            new Case("DELETE", "/families/me/purchases/{id}", "purchase", null, 404),
            new Case("POST", "/families/me/purchases", "none",
                    "{\"date\":\"2026-12-12\",\"storeId\":\"<store>\",\"items\":[{\"productId\":\"<ownProduct>\",\"quantity\":\"1\",\"unitPrice\":\"1.00\"}]}", 400),
            new Case("POST", "/families/me/purchases", "none",
                    "{\"date\":\"2026-12-12\",\"storeId\":\"<ownStore>\",\"items\":[{\"productId\":\"<product>\",\"quantity\":\"1\",\"unitPrice\":\"1.00\"}]}", 400),
            new Case("PUT", "/families/me/pantry/products/{productId}/adjustment", "product", "{\"action\":\"ran_out\"}", 404),
            new Case("PUT", "/families/me/pantry/products/{productId}/removal", "product", null, 404),
            new Case("DELETE", "/families/me/pantry/products/{productId}/removal", "product", null, 404),
            new Case("PUT", "/families/me/shopping-list/suggestions/{productId}/dismissal", "product", null, 404),
            new Case("POST", "/families/me/shopping-list/items", "none", "{\"productId\":\"<product>\"}", 409),
            new Case("PATCH", "/families/me/shopping-list/items/{itemId}/status", "item", "{\"status\":\"completed\"}", 409),
            new Case("PATCH", "/families/me/shopping-list/items/{itemId}/fixed", "item", "{\"fixed\":true}", 409),
            new Case("DELETE", "/families/me/shopping-list/items/{itemId}", "item", null, 409),
            new Case("PUT", "/families/me/bill-reminders/{id}", "bill", "{\"name\":\"Hack\",\"dueDay\":9}", 404),
            new Case("DELETE", "/families/me/bill-reminders/{id}", "bill", null, 404),
            new Case("PATCH", MEMBERS, "member", "{\"responsible\":true}", 400),
            new Case("DELETE", MEMBERS, "member", null, 400),
            new Case("PATCH", MEMBERS + "/name", "member", "{\"name\":\"Hack\"}", 400),
            new Case("PATCH", MEMBERS + "/birth-date", "member", "{\"birthDate\":\"2000-01-01\"}", 400),
            new Case("PATCH", MEMBERS + "/gender", "member", "{\"gender\":\"FEMALE\"}", 400),
            new Case("PUT", MEMBERS + "/primary", "member", null, 400));

    /** Endpoints fora da lista de casos, cada um com o motivo. O security-review.md repete esta lista. */
    private static final Map<String, String> EXCLUDED = new LinkedHashMap<>();

    static {
        for (String key : List.of("GET /families/me/products", "POST /families/me/products", "POST /families/me/products/quick", "GET /families/me/stores",
                "POST /families/me/stores", "GET /families/me/purchases", "GET /families/me/pantry",
                "GET /families/me/shopping-list", "POST /families/me/shopping-list/finish",
                "GET /families/me/shopping-list/suggestions", "GET /families/me/recipes/suggestions",
                "GET /families/me/bill-reminders", "POST /families/me/bill-reminders", "GET /families/me/members",
                "POST /families/me/members", "POST /families/me/receipt-imports", "POST /families",
                "GET /families/me", "PATCH /families/me", "DELETE /families/me/primary-responsible",
                "POST /families/me/invitations", "GET /families/me/invitations/active",
                "DELETE /families/me/invitations/active", "GET /families/me/users", "POST /families/invitations/accept",
                "GET /auth/me", "PUT /auth/me/language", "GET /users/me/notification-reads",
                "PUT /users/me/notification-reads", "GET /families/me/calendar", "DELETE /families/me/calendar",
                "GET /families/me/calendar/connect", "GET /families/me/calendar/events",
                "GET /families/me/calendar/special-dates", "PUT /families/me/calendar/special-dates/note", "POST /families/me/calendar/events", "GET /admin/overview")) {
            EXCLUDED.put(key, SESSION_ONLY);
        }
        EXCLUDED.put("POST /families/invitations/accept", "o id é o código do convite, do próprio usuário; ver FamilyInvitationIntegrationTest");
        EXCLUDED.put("PUT /families/me/purchases/by-access-key/{accessKey}/receipt-total",
                "a chave de acesso é buscada só na família da sessão (404 para a de outra); ver PurchaseIntegrationTest.completingRefusesInvalidInputAndOtherFamiliesKeys");
        EXCLUDED.put("DELETE /families/me/calendar/events/{eventId}", NO_LOCAL_ID);
        EXCLUDED.put("PUT /families/me/calendar/events/{eventId}", NO_LOCAL_ID);
        EXCLUDED.put("PATCH /families/me/calendar/events/{eventId}/done", NO_LOCAL_ID);
        for (String key : List.of("POST /auth/register", "POST /auth/login", "POST /auth/logout",
                "GET /auth/federated/{provider}/start", "GET /auth/federated/{provider}/callback",
                "POST /families/invitations/lookup", "GET /families/me/calendar/callback")) {
            EXCLUDED.put(key, PUBLIC);
        }
    }

    private static final Pattern VARIABLE = Pattern.compile("\\{[^}]+}");

    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private ObjectMapper json;
    @Autowired @Qualifier("requestMappingHandlerMapping") private RequestMappingHandlerMapping mappings;

    private UUID userA;
    private UUID userB;
    private UUID familyA;
    private UUID familyB;
    private final Map<String, String> ids = new LinkedHashMap<>();

    @BeforeEach
    void setUp() throws Exception {
        userA = UUID.randomUUID();
        userB = UUID.randomUUID();
        familyA = UUID.randomUUID();
        familyB = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?), (?, ?)", userA, userA + "@isolation.test",
                userB, userB + "@isolation.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?), (?, ?)", familyA, "Family A", familyB, "Family B");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?), (?, ?)", userA, familyA, userB, familyB);
        seed(userB, "");
        seed(userA, "own");
    }

    /** Cria pela API um conjunto completo de dados; as chaves da família A levam o prefixo "own". */
    private void seed(UUID who, String prefix) throws Exception {
        String product = create(who, "/families/me/products", "{\"name\":\"Milk\",\"category\":\"other\",\"unit\":\"litro\"}");
        String store = create(who, "/families/me/stores", "{\"name\":\"Market\"}");
        String purchase = create(who, "/families/me/purchases", "{\"date\":\"2026-12-12\",\"storeId\":\"" + store
                + "\",\"items\":[{\"productId\":\"" + product + "\",\"quantity\":\"1\",\"unitPrice\":\"5.00\"}]}");
        String item = create(who, "/families/me/shopping-list/items", "{\"productId\":\"" + product + "\"}");
        String bill = create(who, "/families/me/bill-reminders", "{\"name\":\"Rent\",\"dueDay\":5}");
        String member = create(who, "/families/me/members", "{\"name\":\"Ana\"}");
        ids.put(key(prefix, "product"), product);
        ids.put(key(prefix, "store"), store);
        ids.put(key(prefix, "purchase"), purchase);
        ids.put(key(prefix, "item"), item);
        ids.put(key(prefix, "bill"), bill);
        ids.put(key(prefix, "member"), member);
    }

    private static String key(String prefix, String kind) {
        return prefix.isEmpty() ? kind : prefix + Character.toUpperCase(kind.charAt(0)) + kind.substring(1);
    }

    private String create(UUID who, String url, String body) throws Exception {
        String response = mockMvc.perform(request(HttpMethod.POST, url).cookie(session(who))
                .contentType(MediaType.APPLICATION_JSON).content(body)).andReturn().getResponse().getContentAsString();
        return json.readTree(response).get("id").asString();
    }

    private Cookie session(UUID who) {
        return new Cookie("jwt", jwtService.generateToken(who));
    }

    @AfterEach
    void cleanUp() {
        for (UUID id : List.of(familyA, familyB)) {
            for (String table : List.of("pantry_removal", "shopping_suggestion_dismissal", "pantry_adjustment",
                    "purchase_item", "purchase", "shopping_list_item", "receipt_description_mapping",
                    "product", "store", "bill_reminder", "family_member")) {
                jdbc.update("DELETE FROM " + table + " WHERE family_id = ?", id);
            }
        }
        jdbc.update("DELETE FROM user_family WHERE user_id IN (?, ?)", userA, userB);
        jdbc.update("DELETE FROM family WHERE id IN (?, ?)", familyA, familyB);
        jdbc.update("DELETE FROM app_user WHERE id IN (?, ?)", userA, userB);
    }

    private String snapshot() {
        List<String> parts = new ArrayList<>();
        for (String table : List.of("product", "store", "purchase", "purchase_item", "shopping_list_item",
                "pantry_adjustment", "pantry_removal", "shopping_suggestion_dismissal",
                "bill_reminder", "family_member")) {
            parts.add(table + "=" + jdbc.queryForObject("SELECT COALESCE(md5(string_agg(t::text, ',' ORDER BY t::text)), '')"
                    + " FROM " + table + " t WHERE family_id IN (?, ?)", String.class, familyA, familyB));
        }
        return String.join("|", parts);
    }

    private String fill(String template) {
        String result = template;
        for (Map.Entry<String, String> entry : ids.entrySet()) {
            result = result.replace("<" + entry.getKey() + ">", entry.getValue());
        }
        return result;
    }

    @Test
    void sessionOfFamilyANeverReachesDataOfFamilyB() throws Exception {
        String before = snapshot();
        for (Case c : CASES) {
            String path = VARIABLE.matcher(c.pattern()).replaceAll(ids.getOrDefault(c.kind(), "none"));
            var builder = request(HttpMethod.valueOf(c.method()), path).cookie(session(userA));
            if (c.body() != null) {
                builder = builder.contentType(MediaType.APPLICATION_JSON).content(fill(c.body()));
            }
            int status = mockMvc.perform(builder).andReturn().getResponse().getStatus();
            assertEquals(c.expected(), status, c.key() + " com " + c.kind());
            assertEquals(before, snapshot(), "dado alterado por " + c.key() + " com " + c.kind());
        }
    }

    @Test
    void everyAuthenticatedEndpointIsCoveredOrExcluded() {
        Set<String> covered = new TreeSet<>();
        CASES.forEach(c -> covered.add(c.key()));
        Set<String> missing = new TreeSet<>();
        for (RequestMappingInfo info : mappings.getHandlerMethods().keySet()) {
            var handler = mappings.getHandlerMethods().get(info);
            if (!handler.getBeanType().getName().startsWith("com.oraculum.backend")) {
                continue;
            }
            for (String pattern : info.getPathPatternsCondition().getPatternValues()) {
                for (var method : info.getMethodsCondition().getMethods()) {
                    String endpoint = method.name() + " " + pattern;
                    if (!covered.contains(endpoint) && !EXCLUDED.containsKey(endpoint)) {
                        missing.add(endpoint);
                    }
                }
            }
        }
        assertTrue(missing.isEmpty(), "endpoints sem caso de isolamento nem exclusão: " + missing);
    }

    @Test
    void exclusionsAndCasesPointToExistingEndpoints() {
        Set<String> existing = new TreeSet<>();
        for (RequestMappingInfo info : mappings.getHandlerMethods().keySet()) {
            for (String pattern : info.getPathPatternsCondition().getPatternValues()) {
                info.getMethodsCondition().getMethods().forEach(m -> existing.add(m.name() + " " + pattern));
            }
        }
        List<String> stale = new ArrayList<>();
        EXCLUDED.keySet().stream().filter(k -> !existing.contains(k)).forEach(stale::add);
        CASES.stream().map(Case::key).filter(k -> !existing.contains(k)).forEach(stale::add);
        assertTrue(stale.isEmpty(), "entradas que não existem mais: " + stale);
    }
}
