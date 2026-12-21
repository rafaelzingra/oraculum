package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import software.amazon.awssdk.core.SdkBytes;
import software.amazon.awssdk.core.exception.ApiCallTimeoutException;
import software.amazon.awssdk.core.exception.SdkClientException;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.lambda.model.InvokeResponse;
import software.amazon.awssdk.services.lambda.model.LambdaException;

@Tag("unit")
class LambdaSefazTransportTest {
    private static final URI PAGE = URI.create("https://www.nfce.fazenda.sp.gov.br/qrcode?p=1%7C2");

    private static final String ARN = "arn:aws:lambda:sa-east-1:123456789012:function:oraculum-sefaz-fetch";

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
                () -> call(new LambdaSefazTransport((payload, timeout) -> InvokeResponse.builder()
                        .functionError("Unhandled").payload(SdkBytes.fromUtf8String("{}")).build())));
    }

    @Test
    void onlyTransientInvocationFailuresCanBeRetried() {
        SdkException[] passing = {SdkClientException.create("rede"), serviceError(429), serviceError(503)};
        for (SdkException exception : passing) {
            IOException thrown = assertThrows(IOException.class, () -> call(refusing(exception)));
            assertFalse(thrown instanceof HttpTimeoutException);
        }
        for (int status : new int[] {400, 403, 404}) {
            assertThrows(LambdaSefazTransport.FunctionFailedException.class,
                    () -> call(refusing(serviceError(status))));
        }
    }

    @Test
    void invokesTheFunctionInItsOwnRegionWithinTheRemainingTime() {
        var request = LambdaSefazTransport.request(ARN, "{}", Duration.ofMillis(1234));
        assertEquals(ARN, request.functionName());
        assertEquals("{}", request.payload().asUtf8String());
        assertEquals(Duration.ofMillis(1234),
                request.overrideConfiguration().orElseThrow().apiCallTimeout().orElseThrow());
        assertEquals(Region.SA_EAST_1, LambdaSefazTransport.region(ARN));
    }

    @Test
    void productionUsesTheFunctionAndTheRestGoesDirect() {
        var runner = new ApplicationContextRunner().withUserConfiguration(SefazTransportConfiguration.class);
        runner.run(context -> assertInstanceOf(DirectSefazTransport.class, context.getBean(SefazTransport.class)));
        runner.withPropertyValues("receipt.sefaz-fetch-function-arn=" + ARN).run(context ->
                assertInstanceOf(LambdaSefazTransport.class, context.getBean(SefazTransport.class)));
    }

    private static SdkException serviceError(int status) {
        return LambdaException.builder().message("x").statusCode(status).build();
    }

    private static LambdaSefazTransport refusing(SdkException exception) {
        return new LambdaSefazTransport((payload, timeout) -> {
            throw exception;
        });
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
