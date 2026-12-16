package com.oraculum.backend.productphoto;

import java.util.List;

/**
 * Busca de fotos de produto no Open Food Facts e nos projetos irmãos (Feature 041). Falhas viram {@link Unavailable}.
 */
public interface PhotoSearchClient {
    /** Projeto consultado, escolhido pela categoria da 019; todos usam o mesmo software e a mesma API. */
    enum Source {
        FOOD("openfoodfacts.org"),
        BEAUTY("openbeautyfacts.org"),
        PET_FOOD("openpetfoodfacts.org"),
        PRODUCTS("openproductsfacts.org");

        private final String domain;

        Source(String domain) {
            this.domain = domain;
        }

        public String domain() {
            return domain;
        }

        /** Site público do projeto (crédito e página do produto). */
        public String site() {
            return "world." + domain;
        }

        /** Higiene vai para o Open Beauty Facts, pet para o Open Pet Food Facts e limpeza para o Open Products Facts. */
        public static Source of(String category) {
            if ("personal_care".equals(category)) return BEAUTY;
            if ("pet".equals(category)) return PET_FOOD;
            if ("cleaning".equals(category)) return PRODUCTS;
            return FOOD;
        }
    }

    /**
     * {@code sourceId} é o código de barras; {@code url} é a foto da frente (200 px); {@code photographer} é o rótulo
     * do produto (nome e marca); {@code photographerUrl} e {@code sourceUrl} são a página do produto no projeto.
     */
    record Photo(String sourceId, String url, String photographer, String photographerUrl, String sourceUrl) {}

    /** Bytes da miniatura baixada e o tipo dela ({@code image/jpeg}, {@code image/png} ou {@code image/webp}). */
    record Image(byte[] bytes, String contentType) {}

    /** Busca desligada, erro de rede, resposta inesperada ou recusa do Open Food Facts. */
    class Unavailable extends RuntimeException {
        public Unavailable(String message) {
            super(message);
        }
    }

    /** Até 8 fotos de produtos vendidos no Brasil para o nome (pt), no projeto dado. Lista vazia é "nada encontrado". */
    List<Photo> search(String query, Source source);

    /**
     * Baixa a foto para guardar no banco, sem depender do Open Food Facts a cada tela. Quem chama já validou a URL
     * ({@link PhotoUrls#image}); não segue redirecionamento.
     */
    Image download(String url);
}
