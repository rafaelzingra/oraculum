package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import software.amazon.awssdk.core.SdkBytes;
import software.amazon.awssdk.core.exception.ApiCallTimeoutException;
import software.amazon.awssdk.core.exception.SdkClientException;
import software.amazon.awssdk.services.lambda.model.InvokeResponse;

@Tag("unit")
class LambdaSefazTransportTest {
    private static final URI PAGE = URI.create("https://www.nfce.fazenda.sp.gov.br/qrcode?p=1%7C2");

    @Test
    void sendsTheUrlAndDecodesTheAnswer() throws Exception {
        var sent = new AtomicReference<String>();
        var transport = new LambdaSefazTransport((payload, timeout) -> {
            sent.set(payload);
            return answer("{\"status\":200,\"location\":null,\"contentType\":\"text/html; charset=utf-8\",\"body\":\"b2s=\"}");
        });
        var response = transport.get(PAGE, Duration.ofSeconds(4), 10);
        assertTrue(sent.get().contains("\"url\":\"" + PAGE + "\""));
        assertTrue(sent.get().contains("\"timeoutMs\":4000"));
        assertTrue(sent.get().contains("\"maxBytes\":10"));
        assertEquals(200, response.status());
        assertEquals("text/html; charset=utf-8", response.contentType());
        assertArrayEquals("ok".getBytes(), response.body());
    }

    @Test
    void keepsTheRedirectForTheClientToValidate() throws Exception {
        var response = answering("{\"status\":302,\"location\":\"/x\",\"contentType\":\"\",\"body\":\"\"}")
                .get(PAGE, Duration.ofSeconds(1), 10);
        assertEquals(302, response.status());
        assertEquals("/x", response.location());
    }

    @Test
    void separatesNetworkTimeoutAndFunctionFailures() {
        IOException network = assertThrows(IOException.class, () -> call(answering("{\"error\":\"NETWORK\"}")));
        assertFalse(network instanceof HttpTimeoutException);
        assertThrows(HttpTimeoutException.class, () -> call(answering("{\"error\":\"TIMEOUT\"}")));
        assertThrows(HttpTimeoutException.class, () -> call(new LambdaSefazTransport((payload, timeout) -> {
            throw ApiCallTimeoutException.create(1);
        })));
        for (String json : new String[] {"{\"error\":\"NOT_ALLOWED\"}", "{}", "x"}) {
            assertThrows(LambdaSefazTransport.FunctionFailedException.class, () -> call(answering(json)), json);
        }
        assertThrows(LambdaSefazTransport.FunctionFailedException.class,
                () -> call(new LambdaSefazTransport((payload, timeout) -> {
                    throw SdkClientException.create("sem permissão");
                })));
        assertThrows(LambdaSefazTransport.FunctionFailedException.class,
                () -> call(new LambdaSefazTransport((payload, timeout) -> InvokeResponse.builder()
                        .functionError("Unhandled").payload(SdkBytes.fromUtf8String("{}")).build())));
    }

    private static void call(LambdaSefazTransport transport) throws IOException {
        transport.get(PAGE, Duration.ofSeconds(1), 10);
    }

    private static LambdaSefazTransport answering(String json) {
        return new LambdaSefazTransport((payload, timeout) -> answer(json));
    }

    private static InvokeResponse answer(String json) {
        return InvokeResponse.builder().statusCode(200).payload(SdkBytes.fromUtf8String(json)).build();
    }
}
