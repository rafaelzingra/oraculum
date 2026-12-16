package com.oraculum.backend.productphoto;

import java.net.URI;
import java.net.URISyntaxException;

/** Validação das URLs de foto por análise da URL, nunca por prefixo de texto (Feature 041, Grill Q6). */
final class PhotoUrls {
    static final String IMAGE_HOST = "images.openfoodfacts.org";
    static final String SITE_HOST = "world.openfoodfacts.org";
    static final int MAX_LENGTH = 500;

    private PhotoUrls() {
    }

    static boolean image(String value) {
        return valid(value, IMAGE_HOST);
    }

    static boolean site(String value) {
        return valid(value, SITE_HOST);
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
