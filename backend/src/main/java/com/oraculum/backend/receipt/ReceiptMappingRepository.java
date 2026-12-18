package com.oraculum.backend.receipt;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ReceiptMappingRepository {
    public record SuggestedProduct(UUID id, String name, String category, String unit) {}

    private final JdbcTemplate jdbc;

    public ReceiptMappingRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Grava as associações com um único {@code INSERT ... ON CONFLICT}. As chaves já devem estar normalizadas e
     * deduplicadas: o PostgreSQL rejeita o mesmo conflito duas vezes no mesmo comando.
     */
    public void upsert(UUID family, Map<String, UUID> productByDescription) {
        if (productByDescription.isEmpty()) return;
        StringBuilder sql = new StringBuilder(
                "INSERT INTO receipt_description_mapping (family_id, normalized_description, product_id) VALUES ");
        List<Object> args = new ArrayList<>();
        for (var entry : productByDescription.entrySet()) {
            if (!args.isEmpty()) sql.append(", ");
            sql.append("(?, ?, ?)");
            args.add(family);
            args.add(entry.getKey());
            args.add(entry.getValue());
        }
        sql.append(" ON CONFLICT (family_id, normalized_description) DO UPDATE SET product_id = EXCLUDED.product_id");
        jdbc.update(sql.toString(), args.toArray());
    }

    public Map<String, SuggestedProduct> findSuggestions(UUID family, Collection<String> descriptions) {
        Map<String, SuggestedProduct> result = new HashMap<>();
        if (descriptions.isEmpty()) return result;
        String placeholders = String.join(", ", descriptions.stream().map(ignored -> "?").toList());
        List<Object> args = new ArrayList<>();
        args.add(family);
        args.addAll(descriptions);
        jdbc.query("SELECT m.normalized_description, p.id, p.name, p.category, p.unit"
                        + " FROM receipt_description_mapping m"
                        + " JOIN product p ON p.family_id = m.family_id AND p.id = m.product_id"
                        + " WHERE m.family_id = ? AND m.normalized_description IN (" + placeholders + ")",
                rs -> {
                    result.put(rs.getString("normalized_description"), new SuggestedProduct(
                            rs.getObject("id", UUID.class), rs.getString("name"), rs.getString("category"),
                            rs.getString("unit")));
                }, args.toArray());
        return result;
    }

    /** Associa GTINs (14 dígitos, sem repetição) a produtos; GTIN já associado passa a apontar para o novo. */
    public void upsertGtins(UUID family, Map<String, UUID> productByGtin) {
        if (productByGtin.isEmpty()) return;
        StringBuilder sql = new StringBuilder("INSERT INTO receipt_gtin_mapping (family_id, gtin, product_id) VALUES ");
        List<Object> args = new ArrayList<>();
        for (var entry : productByGtin.entrySet()) {
            if (!args.isEmpty()) sql.append(", ");
            sql.append("(?, ?, ?)");
            args.add(family);
            args.add(entry.getKey());
            args.add(entry.getValue());
        }
        sql.append(" ON CONFLICT (family_id, gtin) DO UPDATE SET product_id = EXCLUDED.product_id");
        jdbc.update(sql.toString(), args.toArray());
    }

    public Map<String, SuggestedProduct> findSuggestionsByGtin(UUID family, Collection<String> gtins) {
        Map<String, SuggestedProduct> result = new HashMap<>();
        if (gtins.isEmpty()) return result;
        String placeholders = String.join(", ", gtins.stream().map(ignored -> "?").toList());
        List<Object> args = new ArrayList<>();
        args.add(family);
        args.addAll(gtins);
        jdbc.query("SELECT m.gtin, p.id, p.name, p.category, p.unit"
                        + " FROM receipt_gtin_mapping m"
                        + " JOIN product p ON p.family_id = m.family_id AND p.id = m.product_id"
                        + " WHERE m.family_id = ? AND m.gtin IN (" + placeholders + ")",
                rs -> {
                    result.put(rs.getString("gtin"), new SuggestedProduct(rs.getObject("id", UUID.class),
                            rs.getString("name"), rs.getString("category"), rs.getString("unit")));
                }, args.toArray());
        return result;
    }
}
