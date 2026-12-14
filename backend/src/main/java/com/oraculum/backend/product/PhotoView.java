package com.oraculum.backend.product;

/**
 * Foto de um produto como as respostas a mostram (Feature 041). Produto sem linha em {@code product_photo} vira
 * {@link #NONE}: sem foto e sem pendência.
 */
public record PhotoView(String photoUrl, boolean photoPending, String photographer, String photographerUrl) {
    public static final PhotoView NONE = new PhotoView(null, false, null, null);
    public static final PhotoView PENDING = new PhotoView(null, true, null, null);

    /** Colunas {@code status}, {@code photo_url}, {@code photographer} e {@code photographer_url} (todas anuláveis). */
    public static PhotoView of(String status, String photoUrl, String photographer, String photographerUrl) {
        if ("FOUND".equals(status) && photoUrl != null) {
            return new PhotoView(photoUrl, false, photographer, photographerUrl);
        }
        return "PENDING".equals(status) ? PENDING : NONE;
    }
}
