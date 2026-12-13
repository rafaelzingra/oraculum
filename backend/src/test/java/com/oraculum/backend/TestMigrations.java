package com.oraculum.backend;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.flywaydb.core.Flyway;

/** Aplica as migrations do backend num schema de teste, como o comando {@code flyway:migrate}. */
public final class TestMigrations {
    public static final String DEFAULT_LOCATION = "classpath:db/migration";

    private static final Pattern CURRENT_SCHEMA = Pattern.compile("currentSchema=([^&]+)");

    private TestMigrations() {
    }

    /** Resultado de {@link #reinitialize}; não guarda recursos, existe só para manter o try-with-resources dos testes. */
    public static final class Initialized implements AutoCloseable {
        @Override
        public void close() {
            // Nada a liberar.
        }
    }

    public static void migrate(String url, String username, String password, String schema) {
        migrate(url, username, password, schema, DEFAULT_LOCATION);
    }

    public static void migrate(String url, String username, String password, String schema, String... locations) {
        Flyway.configure()
                .dataSource(url, username, password)
                .schemas(schema)
                .defaultSchema(schema)
                .locations(locations)
                .baselineOnMigrate(true)
                .baselineVersion("0")
                .cleanDisabled(true)
                .load()
                .migrate();
    }

    /** Conteúdo da V1, o mesmo do antigo schema.sql. */
    public static String baselineScript() {
        try (InputStream stream = TestMigrations.class.getResourceAsStream("/db/migration/V1__baseline.sql")) {
            return new String(stream.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Aplica o conteúdo da V1 por JDBC, simulando o schema.sql antigo executado sobre um banco existente. */
    public static void applyBaselineScript(String url, String username, String password) throws SQLException {
        try (Connection connection = DriverManager.getConnection(url, username, password)) {
            connection.createStatement().execute(baselineScript());
        }
    }

    /**
     * Migra o schema indicado em {@code currentSchema} da URL e reaplica a V1 (idempotente), como uma reinicialização
     * do schema sobre um banco que já tem tabelas.
     */
    public static Initialized reinitialize(String url, String username, String password) {
        Matcher matcher = CURRENT_SCHEMA.matcher(url);
        if (!matcher.find()) {
            throw new IllegalArgumentException("A URL precisa de currentSchema.");
        }
        try {
            migrate(url, username, password, matcher.group(1));
            applyBaselineScript(url, username, password);
        } catch (SQLException e) {
            throw new IllegalStateException(e);
        }
        return new Initialized();
    }
}
