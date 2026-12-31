package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class SefazSpReceiptParserTest {
    private final SefazSpReceiptParser parser = new SefazSpReceiptParser();
    private final String fixture = new String(SefazStub.fixture(), StandardCharsets.UTF_8);

    @Test
    void readsIssuerDateAndItemsWithExactDecimals() {
        var receipt = parse(fixture);
        assertEquals("MERCADO EXEMPLO LTDA", receipt.issuerName());
        assertEquals(LocalDate.of(2026, 12, 12), receipt.issueDate());
        assertEquals(4, receipt.items().size());
        assertEquals(new SefazSpReceiptParser.Item("ARROZ TIPO 1 5KG", "1", "UN", "24.90", "7890000000017"), receipt.items().get(0));
        assertEquals(new SefazSpReceiptParser.Item("BANANA PRATA KG", "1.2345", "KG", "5.99", "2000000000022"), receipt.items().get(1));
        assertEquals(new SefazSpReceiptParser.Item("CAFE TORRADO 500G", "2", "PCT", "18.4567", "7890000000031"), receipt.items().get(2));
        assertEquals("1024.90", receipt.items().get(3).unitPrice());
    }

    @Test
    void readsThePaidTotalAndNeverFailsThePageBecauseOfIt() {
        assertEquals("1094.10", parse(fixture).paidTotal());
        assertEquals("1000000.50", parse(fixture.replace("1.094,10", "1.000.000,50")).paidTotal());
        assertEquals("12.30", parse(fixture.replace("1.094,10", "12,30")).paidTotal());
        assertEquals("12.00", parse(fixture.replace("1.094,10", "12")).paidTotal());
        assertEquals("12.50", parse(fixture.replace("1.094,10", "12,5")).paidTotal());
        assertEquals("1094.10", parse(fixture.replace("Valor a pagar R$:", "VALOR A PAGAR R$:")).paidTotal());
        assertNull(parse(fixture.replace("Valor a pagar R$:", "Total")).paidTotal());
        assertNull(parse(fixture.replace("1.094,10", "abc")).paidTotal());
        assertNull(parse(fixture.replace("1.094,10", "1,234")).paidTotal());
        assertNull(parse(fixture.replace("1.094,10", "")).paidTotal());
        assertEquals(4, parse(fixture.replace("1.094,10", "abc")).items().size());
    }

    @Test
    void readsTheItemCodeAndNeverFailsThePageBecauseOfIt() {
        assertEquals("", parse(fixture.replace("(Código: 7890000000017 )", "")).items().get(0).code());
        assertEquals("", parse(fixture.replace("Código: 7890000000017", "Código: ABC")).items().get(0).code());
        assertEquals("7890000000017", parse(fixture.replace("Código: 7890000000017 ", "Código:7890000000017"))
                .items().get(0).code());
    }

    @Test
    void neverReadsConsumerData() {
        String all = parse(fixture).toString();
        assertFalse(all.contains("000.000.000-00"));
        assertFalse(all.contains("CONSUMIDOR"));
    }

    @Test
    void convertsTheIssueInstantToTheSaoPauloDate() {
        var receipt = parse(fixture.replace("12/12/2026 23:30:00 -03:00", "13/12/2026 01:30:00 +00:00"));
        assertEquals(LocalDate.of(2026, 12, 12), receipt.issueDate());
        assertEquals(LocalDate.of(2026, 12, 12),
                parse(fixture.replace("12/12/2026 23:30:00 -03:00", "12/12/2026 23:30:00")).issueDate());
    }

    @Test
    void failsTheWholePageWhenAnyRequiredFieldIsMissingOrUnreadable() {
        for (String broken : new String[] {
            fixture.replace("<strong>Vl. Unit.:</strong>&nbsp;5,99", "<strong>Vl. Unit.:</strong>"),
            fixture.replace("<strong>Qtde.:</strong>2", "<strong>Qtde.:</strong>dois"),
            fixture.replace("<strong>UN: </strong>KG", "<strong>UN: </strong>"),
            fixture.replace("<span class=\"txtTit\">BANANA PRATA KG</span>", "<span class=\"txtTit\"> </span>"),
            fixture.replace("id=\"u20\" class=\"txtTopo\">MERCADO EXEMPLO LTDA", "id=\"u20\" class=\"txtTopo\">"),
            fixture.replace("Emissão: </strong>12/12/2026", "Emissão: </strong>32/12/2026"),
            fixture.replace("Emissão", "Data"),
            fixture.replace("tabResult", "outraTabela"),
            "<html><body><p>Serviço indisponível</p></body></html>",
            ""}) {
            assertThrows(ReceiptExceptions.LookupFailed.class, () -> parse(broken));
        }
    }

    private SefazSpReceiptParser.Receipt parse(String html) {
        return parser.parse(html.getBytes(StandardCharsets.UTF_8), "utf-8");
    }
}
