package com.oraculum.backend.productphoto;

import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Cliente do Pixabay (busca e download da miniatura). Sem chave, não chama a rede. Mensagens de erro nunca levam a
 * chave nem o corpo. Termos: https://pixabay.com/api/docs/ (cache de 24 h, sem hotlink permanente, crédito visível).
 */
@Component
public class PixabayPhotoSearchClient implements PhotoSearchClient {
    static final int PER_PAGE = 8;
    static final int MAX_QUERY = 100;
    static final int MAX_IMAGE_BYTES = 300 * 1024;
    static final Set<String> IMAGE_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final Duration TIMEOUT = Duration.ofSeconds(5);
    private static final String UNAVAILABLE = "Fotos indisponíveis.";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final RestTemplate restTemplate;
    private final String apiKey;
    private final String baseUrl;

    public PixabayPhotoSearchClient(@Value("${app.photos.api-key:}") String apiKey,
                                    @Value("${app.photos.base-url:https://pixabay.com}") String baseUrl) {
        this.apiKey = apiKey == null ? "" : apiKey.strip();
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory() {
            @Override
            protected void prepareConnection(HttpURLConnection connection, String httpMethod) throws IOException {
                super.prepareConnection(connection, httpMethod);
                connection.setInstanceFollowRedirects(false);
            }
        };
        factory.setConnectTimeout(TIMEOUT);
        factory.setReadTimeout(TIMEOUT);
        this.restTemplate = new RestTemplate(factory);
    }

    /** Termo acrescentado na busca estrita: fotos de produto isolado, que no Pixabay costumam ter fundo branco. */
    static final String ISOLATED = " isolado";

    @Override
    public List<Photo> search(String query, boolean food) {
        if (apiKey.isEmpty()) throw new Unavailable(UNAVAILABLE);
        String name = query.strip();
        String strict = name + ISOLATED;
        List<Photo> found = request(strict.length() > MAX_QUERY ? name : strict, food, true);
        return found.isEmpty() ? request(name, food, false) : found;
    }

    private List<Photo> request(String query, boolean food, boolean whiteBackground) {
        String q = query.length() > MAX_QUERY ? query.substring(0, MAX_QUERY) : query;
        try {
            var builder = UriComponentsBuilder.fromUriString(baseUrl + "/api/")
                    .queryParam("key", "{key}").queryParam("q", "{q}").queryParam("lang", "pt")
                    .queryParam("image_type", "photo").queryParam("safesearch", "true")
                    .queryParam("per_page", PER_PAGE);
            if (food) builder.queryParam("category", "food");
            if (whiteBackground) builder.queryParam("colors", "white");
            return parse(restTemplate.getForObject(builder.encode().build(apiKey, q), String.class));
        } catch (RestClientException | IllegalArgumentException | IOException exception) {
            throw new Unavailable(UNAVAILABLE);
        }
    }

    @Override
    public Image download(String url) {
        if (apiKey.isEmpty()) throw new Unavailable(UNAVAILABLE);
        try {
            Image image = restTemplate.execute(java.net.URI.create(url), HttpMethod.GET, null, response -> {
                if (!response.getStatusCode().is2xxSuccessful()) return null;
                MediaType type = response.getHeaders().getContentType();
                String contentType = type == null ? "" : type.getType() + "/" + type.getSubtype();
                if (!IMAGE_TYPES.contains(contentType)) return null;
                try (InputStream body = response.getBody()) {
                    byte[] bytes = body.readNBytes(MAX_IMAGE_BYTES + 1);
                    if (bytes.length == 0 || bytes.length > MAX_IMAGE_BYTES) return null;
                    return new Image(bytes, contentType);
                }
            });
            if (image == null) throw new Unavailable(UNAVAILABLE);
            return image;
        } catch (RestClientException | IllegalArgumentException exception) {
            throw new Unavailable(UNAVAILABLE);
        }
    }

    static List<Photo> parse(String body) throws IOException {
        JsonNode hits = JSON.readTree(body == null ? "" : body).path("hits");
        if (!hits.isArray()) throw new Unavailable(UNAVAILABLE);
        List<Photo> result = new ArrayList<>();
        for (JsonNode hit : hits) {
            String preview = hit.path("previewURL").asText("");
            String user = hit.path("user").asText("");
            String userId = hit.path("user_id").asText("");
            String page = hit.path("pageURL").asText("");
            if (preview.isBlank() || user.isBlank() || userId.isBlank() || page.isBlank()) continue;
            result.add(new Photo(hit.path("id").asText(""), preview, user,
                    "https://pixabay.com/users/" + user + "-" + userId + "/", page));
            if (result.size() == PER_PAGE) break;
        }
        return result;
    }
}
