package com.oraculum.backend.federated;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.net.URI;
import java.util.List;

import com.oraculum.backend.auth.JwtService;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.servlet.view.RedirectView;
import org.springframework.web.util.UriComponentsBuilder;

@Tag("unit")
class FederatedStatelessStateTest {
    private static final String SECRET = "unit-test-secret-with-at-least-32-characters";

    private FederatedIdentityController controller() {
        FederatedIdentityController controller = new FederatedIdentityController(
                mock(FederatedIdentityService.class), new JwtService(SECRET, 3600));
        ReflectionTestUtils.setField(controller, "googleClientId", "client");
        ReflectionTestUtils.setField(controller, "googleClientSecret", "secret");
        ReflectionTestUtils.setField(controller, "googleRedirectUri", "http://localhost/cb");
        ReflectionTestUtils.setField(controller, "frontendUrl", "http://front");
        return controller;
    }

    private String startState(FederatedIdentityController controller) {
        RedirectView view = controller.start("google");
        String url = view.getUrl();
        return UriComponentsBuilder.fromUri(URI.create(url)).build().getQueryParams().getFirst("state");
    }

    private String callbackLocation(FederatedIdentityController controller, String state) {
        ResponseEntity<?> response = controller.callback("google", "code", state, null);
        return response.getHeaders().getFirst("Location");
    }

    @Test
    void callbackAcceptsStateGeneratedByAnotherInstance() {
        String state = startState(controller());
        FederatedIdentityController other = controller();
        RestTemplate rest = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.bindTo(rest).build();
        server.expect(requestTo("https://oauth2.googleapis.com/token"))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));
        ReflectionTestUtils.setField(other, "restTemplate", rest);

        String location = callbackLocation(other, state);

        server.verify();
        assertTrue(location.contains("Falha%20ao%20validar"), location);
    }

    @Test
    void callbackRejectsInvalidState() {
        FederatedIdentityController controller = controller();
        for (String state : List.of("garbage", "")) {
            String location = callbackLocation(controller, state);
            assertTrue(location.contains("Falha%20no%20callback"), location);
        }
        assertEquals(true, callbackLocation(controller, null).contains("Falha%20no%20callback"));
    }
}
