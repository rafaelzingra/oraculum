package com.oraculum.backend.receipt;

import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Set;

/**
 * Texto lido do QR da NFC-e. A chave de acesso é o primeiro campo do parâmetro {@code p}, seguido da versão
 * do QR. Versões aceitas: 2 e 3, conforme o Manual de Especificações Técnicas do DANFE NFC-e e QR Code.
 */
public record QrCode(URI uri, String accessKey) {
    public static final int MAX_LENGTH = 1000;
    private static final Set<String> VERSIONS = Set.of("2", "3");

    public static QrCode parse(String text) {
        if (text == null || text.isBlank() || text.length() > MAX_LENGTH) throw unsupported();
        URI uri;
        try {
            // O QR traz "|" sem codificação no parâmetro p, o que java.net.URI não aceita.
            uri = new URI(text.strip().replace("|", "%7C"));
        } catch (URISyntaxException exception) {
            throw unsupported();
        }
        // O esquema e o host são decididos pela SefazHostPolicy; aqui só se extrai a chave.
        if (uri.getHost() == null || uri.getRawQuery() == null) throw unsupported();
        String p = parameter(uri.getRawQuery(), "p");
        if (p == null) throw unsupported();
        String[] fields = p.split("\\|", -1);
        if (fields.length < 2 || !VERSIONS.contains(fields[1]) || !AccessKey.isValidSaoPauloNfce(fields[0])) {
            throw unsupported();
        }
        return new QrCode(uri, fields[0]);
    }

    private static String parameter(String rawQuery, String name) {
        for (String pair : rawQuery.split("&")) {
            int separator = pair.indexOf('=');
            String key = separator < 0 ? pair : pair.substring(0, separator);
            if (key.equalsIgnoreCase(name) && separator >= 0) {
                return URLDecoder.decode(pair.substring(separator + 1), StandardCharsets.UTF_8);
            }
        }
        return null;
    }

    private static ReceiptExceptions.Unsupported unsupported() {
        return new ReceiptExceptions.Unsupported("QR fora do formato da NFC-e de SP");
    }
}
