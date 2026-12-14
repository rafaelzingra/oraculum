package com.oraculum.backend.productphoto;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

/** Cliente do Pexels (search). Sem chave, não chama a rede. Mensagens de erro nunca levam a chave nem o corpo. */
@Component
public class PexelsPhotoSearchClient implements PhotoSearchClient {
    static final int PER_PAGE = 8;
    private static final Duration TIMEOUT = Duration.ofSeconds(5);
    private static final String UNAVAILABLE = "Fotos indisponíveis.";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final RestTemplate restTemplate;
    private final String apiKey;
    private final String baseUrl;

    public PexelsPhotoSearchClient(@Value("${app.photos.api-key:}") String apiKey,
                                   @Value("${app.photos.base-url:https://api.pexels.com}") String baseUrl) {
        this.apiKey = apiKey == null ? "" : apiKey.strip();
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(TIMEOUT);
        factory.setReadTimeout(TIMEOUT);
        this.restTemplate = new RestTemplate(factory);
    }

    @Override
    public List<Photo> search(String query) {
        if (apiKey.isEmpty()) throw new Unavailable(UNAVAILABLE);
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set(HttpHeaders.AUTHORIZATION, apiKey);
            var uri = UriComponentsBuilder.fromUriString(baseUrl + "/v1/search")
                    .queryParam("query", "{query}").queryParam("locale", "pt-BR")
                    .queryParam("per_page", PER_PAGE).queryParam("orientation", "square")
                    .encode().build(query);
            String body = restTemplate.exchange(uri, HttpMethod.GET, new HttpEntity<>(headers), String.class).getBody();
            return parse(body);
        } catch (RestClientException | IllegalArgumentException | java.io.IOException exception) {
            throw new Unavailable(UNAVAILABLE);
        }
    }

    static List<Photo> parse(String body) throws java.io.IOException {
        JsonNode photos = JSON.readTree(body == null ? "" : body).path("photos");
        if (!photos.isArray()) throw new Unavailable(UNAVAILABLE);
        List<Photo> result = new ArrayList<>();
        for (JsonNode photo : photos) {
            String small = photo.path("src").path("small").asText("");
            String photographer = photo.path("photographer").asText("");
            String photographerUrl = photo.path("photographer_url").asText("");
            String pexelsUrl = photo.path("url").asText("");
            if (small.isBlank() || photographer.isBlank() || photographerUrl.isBlank() || pexelsUrl.isBlank()) continue;
            result.add(new Photo(photo.path("id").asText(""), small, photographer, photographerUrl, pexelsUrl));
            if (result.size() == PER_PAGE) break;
        }
        return result;
    }
}
