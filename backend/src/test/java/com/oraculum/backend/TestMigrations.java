package com.oraculum.backend;

import java.io.IOException;
import java.io.InputStream;
import java.net.URISyntaxException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import org.flywaydb.core.Flyway;

/** Aplica as migrations do backend num schema de teste, como o comando {@code flyway:migrate}. */
public final class TestMigrations {
    public static final String DEFAULT_LOCATION = "classpath:db/migration";

    private static final Pattern CURRENT_SCHEMA = Pattern.compile("currentSchema=([^&]+)");
    private static final Pattern MIGRATION_FILE = Pattern.compile("V(\\d+)__(.+)\\.sql");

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
     * Migra o schema indicado em {@code currentSchema} da URL e reaplica, em ordem, todas as migrations de
     * {@code db/migration} (idempotentes), como uma reinicialização do schema sobre um banco que já tem tabelas.
     * Reaplicar só a V1 deixaria o schema num estado que não existe, por exemplo com tabelas que uma migration
     * posterior removeu.
     */
    public static Initialized reinitialize(String url, String username, String password) {
        Matcher matcher = CURRENT_SCHEMA.matcher(url);
        if (!matcher.find()) {
            throw new IllegalArgumentException("A URL precisa de currentSchema.");
        }
        try {
            migrate(url, username, password, matcher.group(1));
            try (Connection connection = DriverManager.getConnection(url, username, password)) {
                for (Path script : mainMigrations()) {
                    connection.createStatement().execute(Files.readString(script, StandardCharsets.UTF_8));
                }
            }
        } catch (SQLException | IOException e) {
            throw new IllegalStateException(e);
        }
        return new Initialized();
    }

    /** Arquivos {@code V<n>__<descricao>.sql} de {@code db/migration}, em ordem de versão. */
    public static List<Path> mainMigrations() {
        try (Stream<Path> files = Files.list(Path.of(TestMigrations.class.getResource("/db/migration").toURI()))) {
            return files.filter(file -> MIGRATION_FILE.matcher(file.getFileName().toString()).matches())
                    .sorted(Comparator.comparingInt(TestMigrations::version))
                    .toList();
        } catch (IOException | URISyntaxException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Versão e descrição da migration, no formato do histórico do Flyway: {@code 2:shopping list item fixed}. */
    public static String versionAndDescription(Path migration) {
        Matcher matcher = MIGRATION_FILE.matcher(migration.getFileName().toString());
        if (!matcher.matches()) {
            throw new IllegalArgumentException("Não é uma migration: " + migration);
        }
        return matcher.group(1) + ":" + matcher.group(2).replace('_', ' ');
    }

    private static int version(Path migration) {
        Matcher matcher = MIGRATION_FILE.matcher(migration.getFileName().toString());
        if (!matcher.matches()) {
            throw new IllegalArgumentException("Não é uma migration: " + migration);
        }
        return Integer.parseInt(matcher.group(1));
    }
}
