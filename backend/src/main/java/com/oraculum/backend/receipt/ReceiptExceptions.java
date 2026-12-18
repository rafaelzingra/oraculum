package com.oraculum.backend.receipt;

public final class ReceiptExceptions {
    private ReceiptExceptions() {}

    /** O QR não é de uma NFC-e de SP ou aponta para fora da consulta pública da SEFAZ-SP. */
    public static class Unsupported extends RuntimeException {
        public Unsupported(String reason) {
            super(reason);
        }
    }

    /** A consulta à SEFAZ falhou ou a página não pôde ser interpretada. */
    public static class LookupFailed extends RuntimeException {
        public LookupFailed(String reason) {
            super(reason);
        }
    }
}
