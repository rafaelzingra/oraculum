package com.oraculum.backend.productphoto;

import java.util.List;

/** Busca de fotos de produto (Feature 041). Falhas viram {@link Unavailable}; a chave nunca aparece na mensagem. */
public interface PhotoSearchClient {
    /** {@code url} é a miniatura (Pixabay {@code previewURL}); {@code sourceUrl} é a página da foto no Pixabay. */
    record Photo(String sourceId, String url, String photographer, String photographerUrl, String sourceUrl) {}

    /** Bytes da miniatura baixada e o tipo dela ({@code image/jpeg}, {@code image/png} ou {@code image/webp}). */
    record Image(byte[] bytes, String contentType) {}

    /** Sem chave configurada, erro de rede, resposta inesperada ou recusa do Pixabay. */
    class Unavailable extends RuntimeException {
        public Unavailable(String message) {
            super(message);
        }
    }

    /**
     * Até 8 fotos para o nome (pt), com cara de catálogo: primeiro o produto isolado em fundo branco e, se nada vier,
     * a busca só pelo nome. {@code food} restringe à categoria de comida do Pixabay. Lista vazia é "nada encontrado".
     */
    List<Photo> search(String query, boolean food);

    /**
     * Baixa a miniatura para guardar no banco: o Pixabay proíbe hotlink permanente. Quem chama já validou a URL
     * ({@link PhotoUrls#image}); não segue redirecionamento.
     */
    Image download(String url);
}
