package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class QrCodeTest {
    private static final String KEY = SefazStub.KEY;
    private static final String BASE = "https://www.nfce.fazenda.sp.gov.br/NFCeConsultaPublica/Paginas/ConsultaQRCode.aspx?p=";

    @Test
    void validatesSaoPauloNfceAccessKeys() {
        assertTrue(AccessKey.isValidSaoPauloNfce(KEY));
        assertFalse(AccessKey.isValidSaoPauloNfce(KEY.substring(0, 43) + "5"), "dígito verificador");
        assertFalse(AccessKey.isValidSaoPauloNfce("33" + KEY.substring(2)), "outra UF");
        assertFalse(AccessKey.isValidSaoPauloNfce(KEY.substring(0, 20) + "55" + KEY.substring(22)), "modelo 55");
        assertFalse(AccessKey.isValidSaoPauloNfce(KEY.substring(1)), "43 dígitos");
        assertFalse(AccessKey.isValidSaoPauloNfce(null));
        assertEquals(4, AccessKey.checkDigit(KEY.substring(0, 43)));
    }

    @Test
    void extractsKeyFromVersionTwoAndThreeQrCodes() {
        assertEquals(KEY, QrCode.parse(BASE + KEY + "|2|1|1|ABCDEF").accessKey());
        assertEquals(KEY, QrCode.parse(BASE + KEY + "%7C3%7C1").accessKey());
        assertEquals(KEY, QrCode.parse("  " + BASE + KEY + "|2|1|01|10.00|abc|1|HASH  ").accessKey());
    }

    @Test
    void rejectsQrCodesOutsideTheNfceFormat() {
        for (String text : new String[] {
            "", "   ", "texto qualquer", BASE, BASE + KEY, BASE + KEY + "|4|1",
            BASE + KEY.substring(0, 43) + "0|2|1", BASE.replace("?p=", "?x=") + KEY + "|2|1",
            "https://www.nfce.fazenda.sp.gov.br/sem-query", "https://exemplo.test/?p=" + "1".repeat(990)}) {
            assertThrows(ReceiptExceptions.Unsupported.class, () -> QrCode.parse(text), text);
        }
        assertThrows(ReceiptExceptions.Unsupported.class, () -> QrCode.parse(null));
    }

    @Test
    void normalizesDescriptionsWithoutMergingDifferentTexts() {
        assertEquals("CAFE TORRADO 500G", ReceiptDescription.normalize("  café\u00A0torrado   500g ".replace("é", "e")));
        assertEquals("CAFÉ TORRADO", ReceiptDescription.normalize("café\ttorrado"));
        assertTrue(ReceiptDescription.isValidNormalized("A"));
        assertFalse(ReceiptDescription.isValidNormalized(""));
        assertFalse(ReceiptDescription.isValidNormalized("A".repeat(121)));
    }
}
