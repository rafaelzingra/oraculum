package com.oraculum.backend.productphoto;

import java.util.List;

/** Busca de fotos de produto (Feature 041). Falhas viram {@link Unavailable}; a chave nunca aparece na mensagem. */
public interface PhotoSearchClient {
    /** {@code url} é a miniatura (Pexels {@code src.small}). */
    record Photo(String pexelsId, String url, String photographer, String photographerUrl, String pexelsUrl) {}

    /** Sem chave configurada, erro de rede, resposta inesperada ou recusa do Pexels. */
    class Unavailable extends RuntimeException {
        public Unavailable(String message) {
            super(message);
        }
    }

    /** Até 8 fotos quadradas para o nome (pt-BR). Lista vazia significa "nada encontrado". */
    List<Photo> search(String query);
}
