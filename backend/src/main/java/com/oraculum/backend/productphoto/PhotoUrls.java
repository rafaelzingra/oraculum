package com.oraculum.backend.productphoto;

import java.net.URI;
import java.net.URISyntaxException;

/** Validação das URLs de foto por análise da URL, nunca por prefixo de texto (Feature 041, Grill Q6). */
final class PhotoUrls {
    static final int MAX_LENGTH = 500;

    private PhotoUrls() {
    }

    /** Foto servida por {@code images.<projeto>} ou {@code static.<projeto>} de um dos projetos Open Facts. */
    static boolean image(String value) {
        return java.util.Arrays.stream(PhotoSearchClient.Source.values()).anyMatch(source ->
                valid(value, "images." + source.domain()) || valid(value, "static." + source.domain()));
    }

    /** Página no site {@code world.<projeto>} de um dos projetos Open Facts. */
    static boolean site(String value) {
        return java.util.Arrays.stream(PhotoSearchClient.Source.values()).anyMatch(source -> valid(value, source.site()));
    }

    private static boolean valid(String value, String host) {
        if (value == null || value.isEmpty() || value.length() > MAX_LENGTH) return false;
        URI uri;
        try {
            uri = new URI(value);
        } catch (URISyntaxException exception) {
            return false;
        }
        return "https".equalsIgnoreCase(uri.getScheme()) && host.equals(uri.getHost()) && uri.getUserInfo() == null
                && (uri.getPort() == -1 || uri.getPort() == 443);
    }
}
