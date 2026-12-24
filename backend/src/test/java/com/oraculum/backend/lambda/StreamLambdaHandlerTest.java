package com.oraculum.backend.lambda;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

import com.oraculum.backend.purchase.PurchaseDtos;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import tools.jackson.databind.json.JsonMapper;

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

    /**
     * Só o pacote da Lambda tem o Afterburner, que quebrava GET /families/me/purchases em produção
     * ("Multiple definitions of method total found") sem que os testes do pacote normal percebessem.
     */
    @Test
    void purchaseIsWrittenAsJsonWithTheLambdaDependencies() {
        PurchaseDtos.PurchaseResponse purchase = new PurchaseDtos.PurchaseResponse("p", "2026-12-24",
                new PurchaseDtos.StoreResponse("s", "Mercado"),
                List.of(new PurchaseDtos.ItemResponse(
                        new PurchaseDtos.ProductResponse("i", "Leite", "dairy_eggs_deli", "litro"), "2.000", "5.25")));
        new ApplicationContextRunner()
                .withInitializer(new ConfigDataApplicationContextInitializer())
                .withConfiguration(AutoConfigurations.of(JacksonAutoConfiguration.class))
                .run(context -> {
                    String json = context.getBean(JsonMapper.class).writeValueAsString(purchase);
                    assertTrue(json.contains("\"total\":\"10.50\""), json);
                });
    }
}
