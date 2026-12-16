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
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Cliente do Open Food Facts e dos projetos irmãos (Open Beauty Facts, Open Pet Food Facts e Open Products Facts),
 * que rodam o mesmo software: busca textual e download da foto da frente do produto. Sem chave; desligado
 * ({@code app.photos.enabled=false}), não chama a rede. Mensagens de erro nunca levam o corpo da resposta.
 * Política de uso (https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/): User-Agent com nome do app
 * e contato, no máximo 10 buscas por minuto por IP. Fotos sob CC BY-SA 3.0, com crédito "Open Food Facts".
 */
@Component
public class OpenFoodFactsPhotoSearchClient implements PhotoSearchClient {
    static final int PER_PAGE = 8;
    /** Pede mais produtos que o necessário porque parte deles vem sem foto da frente. */
    static final int PAGE_SIZE = 24;
    static final int MAX_QUERY = 100;
    static final int MAX_LABEL = 120;
    static final int MAX_IMAGE_BYTES = 300 * 1024;
    static final Set<String> IMAGE_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final Duration TIMEOUT = Duration.ofSeconds(8);
    private static final String UNAVAILABLE = "photo.unavailable";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final RestTemplate restTemplate;
    private final boolean enabled;
    private final java.util.Map<Source, String> baseUrls;
    private final String userAgent;

    @org.springframework.beans.factory.annotation.Autowired
    public OpenFoodFactsPhotoSearchClient(@Value("${app.photos.enabled:true}") boolean enabled,
                                          @Value("${app.photos.contact:}") String contact,
                                          @Value("${app.photos.base-url:https://world.openfoodfacts.org}") String food,
                                          @Value("${app.photos.beauty-base-url:https://world.openbeautyfacts.org}") String beauty,
                                          @Value("${app.photos.pet-food-base-url:https://world.openpetfoodfacts.org}") String petFood,
                                          @Value("${app.photos.products-base-url:https://world.openproductsfacts.org}") String products) {
        this(enabled, contact, java.util.Map.of(Source.FOOD, food, Source.BEAUTY, beauty, Source.PET_FOOD, petFood,
                Source.PRODUCTS, products));
    }

    OpenFoodFactsPhotoSearchClient(boolean enabled, String contact, java.util.Map<Source, String> baseUrls) {
        this.enabled = enabled;
        java.util.Map<Source, String> trimmed = new java.util.EnumMap<>(Source.class);
        baseUrls.forEach((source, url) -> trimmed.put(source, url.endsWith("/") ? url.substring(0, url.length() - 1) : url));
        this.baseUrls = trimmed;
        this.userAgent = userAgent(contact);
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
        this.restTemplate.getInterceptors().add((request, body, execution) -> {
            request.getHeaders().set(HttpHeaders.USER_AGENT, this.userAgent);
            return execution.execute(request, body);
        });
    }

    /** {@code Oraculum/1.0 (contato)}, como a política pede; o contato vem de {@code OFF_CONTACT}. */
    static String userAgent(String contact) {
        String value = contact == null ? "" : contact.strip().replaceAll("[\\r\\n()]", "");
        return value.isEmpty() ? "Oraculum/1.0" : "Oraculum/1.0 (" + value + ")";
    }

    @Override
    public List<Photo> search(String query, Source source) {
        if (!enabled) throw new Unavailable(UNAVAILABLE);
        String name = query.strip();
        String q = name.length() > MAX_QUERY ? name.substring(0, MAX_QUERY) : name;
        try {
            var uri = UriComponentsBuilder.fromUriString(baseUrls.get(source) + "/cgi/search.pl")
                    .queryParam("search_terms", "{q}").queryParam("search_simple", 1)
                    .queryParam("action", "process").queryParam("json", 1).queryParam("page_size", PAGE_SIZE)
                    .queryParam("cc", "br").queryParam("lc", "pt")
                    .queryParam("fields", "code,product_name,product_name_pt,brands,image_front_small_url")
                    .encode().build(q);
            // Bytes, para o JSON ser lido como UTF-8 mesmo sem charset no Content-Type.
            byte[] body = restTemplate.getForObject(uri, byte[].class);
            return parse(body == null ? "" : new String(body, java.nio.charset.StandardCharsets.UTF_8), source);
        } catch (RestClientException | IllegalArgumentException | IOException exception) {
            throw new Unavailable(UNAVAILABLE);
        }
    }

    @Override
    public Image download(String url) {
        if (!enabled) throw new Unavailable(UNAVAILABLE);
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

    /**
     * Só produtos com código numérico e foto da frente. O rótulo é o nome em português (ou o nome padrão) e a
     * primeira marca; a página do produto no projeto serve de crédito e de origem.
     */
    static List<Photo> parse(String body, Source source) throws IOException {
        JsonNode products = JSON.readTree(body == null ? "" : body).path("products");
        if (!products.isArray()) throw new Unavailable(UNAVAILABLE);
        List<Photo> result = new ArrayList<>();
        for (JsonNode product : products) {
            String code = product.path("code").asText("");
            String image = product.path("image_front_small_url").asText("");
            if (!code.matches("\\d{1,20}") || image.isBlank()) continue;
            String page = "https://" + source.site() + "/product/" + code;
            result.add(new Photo(code, image, label(product), page, page));
            if (result.size() == PER_PAGE) break;
        }
        return result;
    }

    private static String label(JsonNode product) {
        String name = product.path("product_name_pt").asText("").strip();
        if (name.isEmpty()) name = product.path("product_name").asText("").strip();
        String brand = product.path("brands").asText("").split(",")[0].strip();
        String label = name.isEmpty() ? brand : brand.isEmpty() || name.toLowerCase().contains(brand.toLowerCase())
                ? name : name + " · " + brand;
        if (label.isEmpty()) label = "Open Food Facts";
        return label.length() > MAX_LABEL ? label.substring(0, MAX_LABEL) : label;
    }
}
