package com.oraculum.backend.federated;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.net.URI;
import java.util.UUID;

import com.oraculum.backend.auth.AccessNotAllowedException;
import com.oraculum.backend.auth.JwtService;
import com.oraculum.backend.auth.LoginEvents;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

@Tag("unit")
class FederatedLoginEventTest {
    private static final String SECRET = "unit-test-secret-with-at-least-32-characters";

    private final FederatedIdentityService identityService = mock(FederatedIdentityService.class);
    private final LoginEvents loginEvents = mock(LoginEvents.class);

    private FederatedIdentityController controller() {
        FederatedIdentityController controller = new FederatedIdentityController(
                identityService, new JwtService(SECRET, 3600), loginEvents) {
            @Override
            Claims validateIdToken(String provider, String clientId, String nonce, String idToken) {
                return new Claims("sub-1", "pessoa@example.com", true);
            }
        };
        ReflectionTestUtils.setField(controller, "googleClientId", "client");
        ReflectionTestUtils.setField(controller, "googleClientSecret", "secret");
        ReflectionTestUtils.setField(controller, "googleRedirectUri", "http://localhost/cb");
        ReflectionTestUtils.setField(controller, "frontendUrl", "http://front");
        RestTemplate rest = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.bindTo(rest).build();
        server.expect(requestTo("https://oauth2.googleapis.com/token"))
                .andRespond(withSuccess("{\"id_token\":\"x\"}", MediaType.APPLICATION_JSON));
        ReflectionTestUtils.setField(controller, "restTemplate", rest);
        return controller;
    }

    private ResponseEntity<?> callback(FederatedIdentityController controller) {
        String url = controller.start("google").getUrl();
        String state = UriComponentsBuilder.fromUri(URI.create(url)).build().getQueryParams().getFirst("state");
        return controller.callback("google", "code", state, null);
    }

    @Test
    void recordsLoginEventOnGoogleSuccess() {
        UUID accountId = UUID.randomUUID();
        when(identityService.resolve(any(), any(), any(), org.mockito.ArgumentMatchers.anyBoolean()))
                .thenReturn(accountId);

        ResponseEntity<?> response = callback(controller());

        assertTrue(response.getHeaders().getFirst("Location").contains("federatedSuccess=true"));
        verify(loginEvents).record(accountId);
    }

    @Test
    void doesNotRecordLoginEventWhenAccessIsNotAllowed() {
        when(identityService.resolve(any(), any(), any(), org.mockito.ArgumentMatchers.anyBoolean()))
                .thenThrow(new AccessNotAllowedException());

        callback(controller());

        verify(loginEvents, never()).record(any());
    }
}
