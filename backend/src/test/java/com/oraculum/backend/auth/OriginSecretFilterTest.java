package com.oraculum.backend.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

@Tag("unit")
class OriginSecretFilterTest {
    private MockHttpServletResponse run(String configured, String header) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        if (header != null) {
            request.addHeader("X-Origin-Secret", header);
        }
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();
        new OriginSecretFilter(configured).doFilter(request, response, chain);
        if (response.getStatus() == 200) {
            assertNotNull(chain.getRequest());
        } else {
            assertNull(chain.getRequest());
        }
        return response;
    }

    @Test
    void withoutConfiguredSecretEverythingPasses() throws Exception {
        assertEquals(200, run("", null).getStatus());
        assertEquals(200, run("", "anything").getStatus());
    }

    @Test
    void correctSecretPasses() throws Exception {
        assertEquals(200, run("s3cret", "s3cret").getStatus());
    }

    @Test
    void wrongOrMissingSecretIsForbiddenWithoutBody() throws Exception {
        MockHttpServletResponse wrong = run("s3cret", "other");
        assertEquals(403, wrong.getStatus());
        assertEquals("", wrong.getContentAsString());
        assertEquals(403, run("s3cret", null).getStatus());
        assertEquals(403, run("s3cret", "").getStatus());
    }
}
