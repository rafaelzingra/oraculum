package com.oraculum.backend.receipt;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.Map;
import java.util.function.BiFunction;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import software.amazon.awssdk.core.SdkBytes;
import software.amazon.awssdk.core.exception.ApiCallTimeoutException;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.exception.SdkServiceException;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.lambda.LambdaClient;
import software.amazon.awssdk.services.lambda.model.InvokeRequest;
import software.amazon.awssdk.services.lambda.model.InvokeResponse;

/**
 * A SEFAZ-SP derruba conexões de fora do Brasil e o backend roda em {@code us-east-1}: em produção o GET sai de
 * uma Lambda em São Paulo ({@code infra/sefaz-fetch}).
 */
class LambdaSefazTransport implements SefazTransport {
    private static final Logger LOG = LoggerFactory.getLogger(LambdaSefazTransport.class);
    private static final ObjectMapper JSON = new ObjectMapper();

    /** A função não pôde ser chamada ou quebrou: é configuração, não instabilidade da SEFAZ. */
    static class FunctionFailedException extends RuntimeException {
        private static final long serialVersionUID = 1L;

        FunctionFailedException(String message) {
            super(message);
        }
    }

    private final BiFunction<String, Duration, InvokeResponse> invoker;

    LambdaSefazTransport(String functionArn) {
        this(new AwsInvoker(functionArn));
    }

    LambdaSefazTransport(BiFunction<String, Duration, InvokeResponse> invoker) {
        this.invoker = invoker;
    }

    @Override
    public Response get(URI uri, Duration timeout, int maxBytes) throws IOException {
        InvokeResponse invoked;
        try {
            invoked = invoker.apply(JSON.writeValueAsString(
                    Map.of("url", uri.toString(), "timeoutMs", timeout.toMillis(), "maxBytes", maxBytes)), timeout);
        } catch (ApiCallTimeoutException exception) {
            throw new HttpTimeoutException("função sem resposta no prazo");
        } catch (SdkException exception) {
            // Só o tipo: a mensagem não é nossa e o pedido leva a chave do cupom.
            String type = exception.getClass().getSimpleName();
            if (isTransient(exception)) {
                LOG.warn("Chamada à função de consulta à SEFAZ falhou: {}", type);
                throw new IOException("falha passageira ao chamar a função");
            }
            LOG.error("Função de consulta à SEFAZ não pôde ser chamada: {}", type);
            throw new FunctionFailedException("chamada recusada");
        }
        if (invoked.functionError() != null) {
            LOG.error("Função de consulta à SEFAZ quebrou: {}", invoked.functionError());
            throw new FunctionFailedException("erro na função");
        }
        return parse(invoked.payload());
    }

    /** Rede entre as regiões, limite de concorrência (429) e 5xx passam; permissão ou função inexistente, não. */
    private static boolean isTransient(SdkException exception) {
        return !(exception instanceof SdkServiceException service)
                || service.statusCode() == 429 || service.statusCode() >= 500;
    }

    static InvokeRequest request(String functionArn, String payload, Duration timeout) {
        return InvokeRequest.builder().functionName(functionArn).payload(SdkBytes.fromUtf8String(payload))
                .overrideConfiguration(options -> options.apiCallTimeout(timeout)).build();
    }

    static Region region(String functionArn) {
        return Region.of(functionArn.split(":")[3]);
    }

    private static Response parse(SdkBytes payload) throws IOException {
        try {
            JsonNode json = JSON.readTree(payload.asByteArray());
            String error = json.path("error").asText("");
            if (error.equals("TIMEOUT")) throw new HttpTimeoutException("SEFAZ sem resposta no prazo");
            if (error.equals("NETWORK")) throw new IOException("falha de rede na SEFAZ");
            if (!error.isEmpty() || !json.path("status").isInt()) {
                throw new FunctionFailedException("resposta inesperada");
            }
            return new Response(json.get("status").intValue(), json.path("location").textValue(),
                    json.path("contentType").asText(""), json.path("body").binaryValue());
        } catch (JsonProcessingException exception) {
            throw new FunctionFailedException("resposta ilegível");
        }
    }

    /** Cliente criado na primeira importação, para não pesar no cold start nem entrar no snapshot. */
    private static final class AwsInvoker implements BiFunction<String, Duration, InvokeResponse> {
        private final String functionArn;
        private volatile LambdaClient lambda;

        private AwsInvoker(String functionArn) {
            this.functionArn = functionArn;
        }

        @Override
        public InvokeResponse apply(String payload, Duration timeout) {
            return client().invoke(request(functionArn, payload, timeout));
        }

        private synchronized LambdaClient client() {
            if (lambda == null) {
                lambda = LambdaClient.builder().region(region(functionArn))
                        .httpClientBuilder(UrlConnectionHttpClient.builder()).build();
            }
            return lambda;
        }
    }
}
