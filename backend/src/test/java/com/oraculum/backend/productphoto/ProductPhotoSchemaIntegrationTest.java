package com.oraculum.backend.productphoto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.UUID;

import com.oraculum.backend.TestMigrations;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/** Feature 041, T001: tabelas, FK composta, cascata e linhas pendentes dos produtos existentes. */
@Tag("integration")
class ProductPhotoSchemaIntegrationTest {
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
        schema = "product_photo_" + UUID.randomUUID().toString().replace("-", "");
        url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        TestMigrations.migrate(url, username, password, schema);
    }

    @AfterEach
    void dropSchema() throws SQLException {
        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
        }
    }

    @Test
    void existingProductsGetAPendingRowAndMigrationIsIdempotent() throws Exception {
        UUID family = UUID.randomUUID();
        UUID product = UUID.randomUUID();
        try (Connection connection = DriverManager.getConnection(url, username, password)) {
            Statement statement = connection.createStatement();
            statement.execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'Family')");
            statement.execute("INSERT INTO product (id, family_id, name, category, unit) VALUES ('" + product + "', '"
                    + family + "', 'Rice', 'other', 'unidade')");
            assertEquals(0, count(connection, "SELECT count(*) FROM product_photo"));

            String script = Files.readString(Path.of(TestMigrations.class.getResource("/db/migration/V11__product_photo.sql").toURI()));
            statement.execute(script);
            statement.execute(script);

            assertEquals(1, count(connection, "SELECT count(*) FROM product_photo WHERE product_id = '" + product
                    + "' AND status = 'PENDING' AND claimed_until IS NULL AND chosen_by_user = false"));
        }
    }

    @Test
    void rejectsPhotoOfAnotherFamilyAndInvalidStatusAndCascadesKeepingAttempts() throws Exception {
        UUID family = UUID.randomUUID();
        UUID other = UUID.randomUUID();
        UUID product = UUID.randomUUID();
        try (Connection connection = DriverManager.getConnection(url, username, password)) {
            Statement statement = connection.createStatement();
            statement.execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'A'), ('" + other + "', 'B')");
            statement.execute("INSERT INTO product (id, family_id, name, category, unit) VALUES ('" + product + "', '"
                    + family + "', 'Rice', 'other', 'unidade')");

            assertThrows(SQLException.class, () -> connection.createStatement().execute(
                    "INSERT INTO product_photo (product_id, family_id, status) VALUES ('" + product + "', '" + other
                            + "', 'PENDING')"));
            assertThrows(SQLException.class, () -> connection.createStatement().execute(
                    "INSERT INTO product_photo (product_id, family_id, status) VALUES ('" + product + "', '" + family
                            + "', 'BOGUS')"));
            statement.execute("INSERT INTO product_photo (product_id, family_id, status) VALUES ('" + product + "', '"
                    + family + "', 'PENDING')");
            statement.execute("INSERT INTO photo_search_attempt (id, product_id, attempted_at) VALUES ('"
                    + UUID.randomUUID() + "', '" + product + "', now())");

            statement.execute("DELETE FROM product WHERE id = '" + product + "'");

            assertEquals(0, count(connection, "SELECT count(*) FROM product_photo"));
            assertEquals(1, count(connection, "SELECT count(*) FROM photo_search_attempt"));
        }
    }

    @Test
    void v16ReturnsOnlyNoPhotoRowsOfTheSiblingCategoriesToPendingAndClearsTheCache() throws Exception {
        UUID family = UUID.randomUUID();
        try (Connection connection = DriverManager.getConnection(url, username, password)) {
            Statement statement = connection.createStatement();
            statement.execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'Family')");
            String[][] rows = {
                {"personal_care", "NOT_FOUND"}, {"pet", "NOT_FOUND"}, {"cleaning", "NOT_FOUND"}, {"other", "NOT_FOUND"},
                {"cleaning", "FOUND"}, {"pet", "REMOVED"},
            };
            UUID[] products = new UUID[rows.length];
            for (int i = 0; i < rows.length; i++) {
                products[i] = UUID.randomUUID();
                statement.execute("INSERT INTO product (id, family_id, name, category, unit) VALUES ('" + products[i]
                        + "', '" + family + "', 'Item " + i + "', '" + rows[i][0] + "', 'unidade')");
                statement.execute("INSERT INTO product_photo (product_id, family_id, status, claimed_until) VALUES ('" + products[i]
                        + "', '" + family + "', '" + rows[i][1] + "', now())");
            }
            statement.execute("INSERT INTO photo_search_cache (query, photos, fetched_at) VALUES ('off:food:sabão', '[]', now())");

            String script = Files.readString(Path.of(TestMigrations.class.getResource(
                    "/db/migration/V16__product_photo_open_facts_siblings.sql").toURI()));
            statement.execute(script);
            statement.execute(script);

            String[] expected = {"PENDING", "PENDING", "PENDING", "NOT_FOUND", "FOUND", "REMOVED"};
            for (int i = 0; i < rows.length; i++) {
                assertEquals(1, count(connection, "SELECT count(*) FROM product_photo WHERE product_id = '" + products[i]
                        + "' AND status = '" + expected[i] + "'"), rows[i][0] + " " + rows[i][1]);
            }
            assertEquals(3, count(connection, "SELECT count(*) FROM product_photo WHERE status = 'PENDING' AND claimed_until IS NULL"));
            assertEquals(0, count(connection, "SELECT count(*) FROM photo_search_cache"));
        }
    }

    private static int count(Connection connection, String sql) throws SQLException {
        ResultSet rows = connection.createStatement().executeQuery(sql);
        rows.next();
        return rows.getInt(1);
    }
}
