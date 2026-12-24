package com.oraculum.backend.federated;

import static org.junit.jupiter.api.Assertions.assertTrue;

import com.oraculum.backend.auth.JwtService;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

/** Feature 051: o Google sempre pede a escolha de conta. */
@Tag("unit")
class GoogleStartUrlTest {
    @Test
    void startUrlAsksToSelectAccount() {
        FederatedIdentityController controller = new FederatedIdentityController(
                null, new JwtService("test-secret-with-at-least-thirty-two-characters", 3600));
        ReflectionTestUtils.setField(controller, "googleClientId", "client-1");
        ReflectionTestUtils.setField(controller, "googleRedirectUri", "http://localhost/cb");
        String url = controller.start("google").getUrl();
        assertTrue(url.contains("prompt=select_account"));
    }
}
