package com.oraculum.backend.lambda;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class StreamLambdaHandlerTest {
    private static final String HEALTH_REQUEST = """
            {
              "version": "2.0",
              "routeKey": "$default",
              "rawPath": "/actuator/health",
              "rawQueryString": "",
              "headers": {"host": "example.lambda-url.us-east-1.on.aws"},
              "requestContext": {
                "http": {"method": "GET", "path": "/actuator/health", "protocol": "HTTP/1.1", "sourceIp": "127.0.0.1"}
              },
              "isBase64Encoded": false
            }
            """;

    @Test
    void healthRequestInHttpApiV2FormatReturnsUp() throws Exception {
        System.setProperty("management.health.db.enabled", "false");
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        new StreamLambdaHandler().handleRequest(
                new ByteArrayInputStream(HEALTH_REQUEST.getBytes(StandardCharsets.UTF_8)), output, null);
        String response = output.toString(StandardCharsets.UTF_8);
        assertTrue(response.contains("\"statusCode\":200"), response);
        assertTrue(response.contains("UP"), response);
    }
}
