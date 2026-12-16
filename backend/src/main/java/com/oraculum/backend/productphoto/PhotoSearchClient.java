package com.oraculum.backend.productphoto;

import java.util.List;

/** Busca de fotos de produto no Open Food Facts (Feature 041). Falhas viram {@link Unavailable}. */
public interface PhotoSearchClient {
    /**
     * {@code sourceId} é o código de barras; {@code url} é a foto da frente (200 px); {@code photographer} é o rótulo
     * do produto (nome e marca); {@code photographerUrl} e {@code sourceUrl} são a página do produto no Open Food Facts.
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

    /** Até 8 fotos de produtos vendidos no Brasil para o nome (pt). Lista vazia é "nada encontrado". */
    List<Photo> search(String query);

    /**
     * Baixa a foto para guardar no banco, sem depender do Open Food Facts a cada tela. Quem chama já validou a URL
     * ({@link PhotoUrls#image}); não segue redirecionamento.
     */
    Image download(String url);
}
