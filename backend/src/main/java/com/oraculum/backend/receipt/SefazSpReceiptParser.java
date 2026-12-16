package com.oraculum.backend.receipt;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.springframework.stereotype.Component;

/**
 * Interpreta a página pública da NFC-e da SEFAZ-SP. Lê só emitente, data de emissão e itens; a seção do
 * consumidor não é lida. Tudo ou nada: qualquer campo ausente ou ilegível invalida a página inteira.
 */
@Component
public class SefazSpReceiptParser {
    static final ZoneId SAO_PAULO = ZoneId.of("America/Sao_Paulo");
    private static final Pattern ISSUED_AT = Pattern.compile(
            "Emiss[aã]o:?\\s*(\\d{2})/(\\d{2})/(\\d{4})\\s+(\\d{2}):(\\d{2}):(\\d{2})(?:\\s*([+-]\\d{2}:\\d{2}))?");
    private static final Pattern BRAZILIAN_NUMBER = Pattern.compile("\\d{1,3}(\\.\\d{3})+(,\\d+)?|\\d+(,\\d+)?");

    public record Item(String description, String quantity, String unit, String unitPrice, String code) {}

    public record Receipt(String issuerName, LocalDate issueDate, List<Item> items) {}

    public Receipt parse(byte[] html, String charset) {
        Document document;
        try {
            document = Jsoup.parse(new ByteArrayInputStream(html), charset, "");
        } catch (IOException | IllegalArgumentException exception) {
            throw unreadable();
        }
        String issuer = text(document.selectFirst("#u20"));
        if (issuer.isEmpty()) issuer = text(document.selectFirst(".txtTopo"));
        if (issuer.isEmpty()) throw unreadable();
        LocalDate issueDate = issueDate(document);
        List<Item> items = new ArrayList<>();
        for (Element row : document.select("#tabResult tr")) {
            Element description = row.selectFirst("span.txtTit, span.txtTit2");
            if (description == null) continue;
            items.add(new Item(required(text(description)), number(value(row, "span.Rqtd")),
                    required(value(row, "span.RUN")).toUpperCase(Locale.ROOT), number(value(row, "span.RvlUnit")), code(row)));
        }
        if (items.isEmpty()) throw unreadable();
        return new Receipt(issuer, issueDate, List.copyOf(items));
    }

    private static LocalDate issueDate(Document document) {
        Element infos = document.selectFirst("#infos");
        Matcher matcher = ISSUED_AT.matcher(clean(infos != null ? infos.text() : document.body().text()));
        if (!matcher.find()) throw unreadable();
        try {
            LocalDateTime local = LocalDateTime.of(Integer.parseInt(matcher.group(3)),
                    Integer.parseInt(matcher.group(2)), Integer.parseInt(matcher.group(1)),
                    Integer.parseInt(matcher.group(4)), Integer.parseInt(matcher.group(5)),
                    Integer.parseInt(matcher.group(6)));
            if (matcher.group(7) == null) return local.toLocalDate();
            return OffsetDateTime.of(local, ZoneOffset.of(matcher.group(7))).atZoneSameInstant(SAO_PAULO)
                    .toLocalDate();
        } catch (DateTimeException exception) {
            throw unreadable();
        }
    }

    private static final Pattern CODE = Pattern.compile("C[óo]digo:?\\s*(\\d+)");

    /** Código do item ("Código: 789..."); qualquer falha vira vazio e nunca invalida a página. */
    private static String code(Element row) {
        try {
            Element element = row.selectFirst("span.RCod");
            if (element == null) return "";
            Matcher matcher = CODE.matcher(clean(element.text()));
            return matcher.find() ? matcher.group(1) : "";
        } catch (RuntimeException exception) {
            return "";
        }
    }

    /** Texto próprio do elemento, sem o rótulo em {@code <strong>} (ex.: "Qtde.:"). */
    private static String value(Element row, String selector) {
        Element element = row.selectFirst(selector);
        return element == null ? "" : clean(element.ownText());
    }

    private static String number(String value) {
        if (!BRAZILIAN_NUMBER.matcher(value).matches()) throw unreadable();
        return value.replace(".", "").replace(',', '.');
    }

    private static String required(String value) {
        if (value.isEmpty()) throw unreadable();
        return value;
    }

    private static String text(Element element) {
        return element == null ? "" : clean(element.text());
    }

    private static String clean(String value) {
        return value.replace('\u00A0', ' ').replaceAll("\\s+", " ").strip();
    }

    private static ReceiptExceptions.LookupFailed unreadable() {
        return new ReceiptExceptions.LookupFailed("PAGE_UNREADABLE");
    }
}
