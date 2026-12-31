package com.oraculum.backend.receipt;

/** Chave de acesso de 44 dígitos de uma NFC-e emitida em São Paulo (UF 35, modelo 65). */
public final class AccessKey {
    private static final String SAO_PAULO = "35";
    private static final String NFCE_MODEL = "65";

    private AccessKey() {}

    public static boolean isValidSaoPauloNfce(String value) {
        if (value == null || !value.matches("[0-9]{44}")) return false;
        return value.startsWith(SAO_PAULO) && value.substring(20, 22).equals(NFCE_MODEL)
                && checkDigit(value.substring(0, 43)) == value.charAt(43) - '0';
    }

    /** CNPJ do emitente (posições 7 a 20 da chave). */
    public static String cnpj(String accessKey) {
        return accessKey.substring(6, 20);
    }

    /** Raiz do CNPJ do emitente (8 primeiros dígitos do CNPJ). */
    public static String cnpjRoot(String accessKey) {
        return accessKey.substring(6, 14);
    }

    /** Dígito verificador módulo 11, com pesos de 2 a 9 aplicados da direita para a esquerda. */
    static int checkDigit(String first43) {
        int sum = 0;
        int weight = 2;
        for (int i = first43.length() - 1; i >= 0; i--) {
            sum += (first43.charAt(i) - '0') * weight;
            weight = weight == 9 ? 2 : weight + 1;
        }
        int digit = 11 - sum % 11;
        return digit >= 10 ? 0 : digit;
    }
}
