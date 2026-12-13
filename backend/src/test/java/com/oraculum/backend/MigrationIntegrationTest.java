package com.oraculum.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.net.URISyntaxException;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Comparator;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.flywaydb.core.api.exception.FlywayValidateException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;

@Tag("integration")
class MigrationIntegrationTest {
    private static final String TEST_LOCATION = "classpath:db/test-migration";
    private static final String TEST_MIGRATION_HISTORY = "9999:add family test note:true";
    private static final Pattern MIGRATION_FILE = Pattern.compile("V(\\d+)__(.+)\\.sql");

    private String baseUrl;
    private String username;
    private String password;
    private String schema;
    private String url;

    @BeforeEach
    void createSchema() throws SQLException {
        baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        schema = "migration_" + UUID.randomUUID().toString().replace("-", "");
        url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
    }

    @AfterEach
    void dropSchema() throws SQLException {
        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
        }
    }

    @Test
    void migratesEmptyDatabaseAndRecordsBaseline() throws SQLException {
        TestMigrations.migrate(url, username, password, schema);

        try (Connection connection = DriverManager.getConnection(url, username, password)) {
            assertTrue(tableExists(connection, "app_user"));
            assertTrue(tableExists(connection, "purchase_item"));
            assertEquals(mainHistory(), history(connection));
        }
    }

    @Test
    void baselinesExistingDatabaseWithoutHistoryAndKeepsData() throws SQLException {
        TestMigrations.applyBaselineScript(url, username, password);
        UUID family = UUID.randomUUID();
        try (Connection connection = DriverManager.getConnection(url, username, password)) {
            connection.createStatement().execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'Family')");
        }

        TestMigrations.migrate(url, username, password, schema);

        try (Connection connection = DriverManager.getConnection(url, username, password)) {
            assertEquals(1, countFamilies(connection, family));
            assertEquals("0:<< Flyway Baseline >>:true|" + mainHistory(), history(connection));
        }

        TestMigrations.migrate(url, username, password, schema);

        try (Connection connection = DriverManager.getConnection(url, username, password)) {
            assertEquals(1, countFamilies(connection, family));
            assertEquals("0:<< Flyway Baseline >>:true|" + mainHistory(), history(connection));
        }
    }

    @Test
    void appliesOnlyTheNewVersionOverExistingData() throws SQLException {
        TestMigrations.migrate(url, username, password, schema);
        UUID family = UUID.randomUUID();
        try (Connection connection = DriverManager.getConnection(url, username, password)) {
            connection.createStatement().execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'Family')");
        }

        TestMigrations.migrate(url, username, password, schema, TestMigrations.DEFAULT_LOCATION, TEST_LOCATION);

        try (Connection connection = DriverManager.getConnection(url, username, password)) {
            assertEquals(1, countFamilies(connection, family));
            connection.createStatement().execute("UPDATE family SET test_note = 'ok' WHERE id = '" + family + "'");
            assertEquals(mainHistory() + "|" + TEST_MIGRATION_HISTORY, history(connection));
        }
    }

    @Test
    void failsValidationWhenAnAppliedMigrationChanges() throws IOException {
        Path directory = Files.createTempDirectory("migrations");
        Path migration = directory.resolve("V1__baseline.sql");
        try {
            Files.writeString(migration, TestMigrations.baselineScript());
            String location = "filesystem:" + directory.toAbsolutePath();
            TestMigrations.migrate(url, username, password, schema, location);

            Files.writeString(migration, TestMigrations.baselineScript() + "\n-- edited after applied\n");

            assertThrows(FlywayValidateException.class,
                    () -> TestMigrations.migrate(url, username, password, schema, location));
        } finally {
            Files.deleteIfExists(migration);
            Files.deleteIfExists(directory);
        }
    }

    @Test
    void backendDoesNotCreateTablesInAnEmptySchema() throws SQLException {
        try (ConfigurableApplicationContext ignored = new SpringApplicationBuilder(BackendApplication.class)
                .run("--server.port=0", "--spring.datasource.url=" + url,
                        "--spring.datasource.username=" + username, "--spring.datasource.password=" + password);
                Connection connection = DriverManager.getConnection(url, username, password)) {
            ResultSet tables = connection.createStatement().executeQuery(
                    "SELECT count(*) FROM information_schema.tables WHERE table_schema = '" + schema + "'");
            assertTrue(tables.next());
            assertEquals(0, tables.getInt(1));
        }
    }

    private boolean tableExists(Connection connection, String table) throws SQLException {
        ResultSet rows = connection.createStatement().executeQuery(
                "SELECT count(*) FROM information_schema.tables WHERE table_schema = '" + schema
                        + "' AND table_name = '" + table + "'");
        rows.next();
        return rows.getInt(1) == 1;
    }

    private int countFamilies(Connection connection, UUID family) throws SQLException {
        ResultSet rows = connection.createStatement().executeQuery("SELECT count(*) FROM family WHERE id = '" + family + "'");
        rows.next();
        return rows.getInt(1);
    }

    /** Histórico esperado das migrations de {@code db/migration}, no formato de {@link #history}, em ordem de versão. */
    private static String mainHistory() {
        URL directory = MigrationIntegrationTest.class.getResource("/db/migration");
        try (Stream<Path> files = Files.list(Path.of(directory.toURI()))) {
            return files.map(file -> MIGRATION_FILE.matcher(file.getFileName().toString()))
                    .filter(Matcher::matches)
                    .sorted(Comparator.comparingInt(matcher -> Integer.parseInt(matcher.group(1))))
                    .map(matcher -> matcher.group(1) + ":" + matcher.group(2).replace('_', ' ') + ":true")
                    .collect(Collectors.joining("|"));
        } catch (IOException | URISyntaxException e) {
            throw new IllegalStateException(e);
        }
    }

    private String history(Connection connection) throws SQLException {
        ResultSet rows = connection.createStatement().executeQuery(
                "SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank");
        StringBuilder result = new StringBuilder();
        while (rows.next()) {
            if (!result.isEmpty()) {
                result.append('|');
            }
            result.append(rows.getString(1)).append(':').append(rows.getString(2)).append(':').append(rows.getBoolean(3));
        }
        return result.toString();
    }
}
