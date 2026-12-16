package com.oraculum.backend.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.UUID;

import com.oraculum.backend.TestMigrations;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("integration")
class ProductSchemaIntegrationTest {

    @Test
    void initializesEmptyDatabaseWithProductConstraints() throws SQLException {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "product_catalog_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;

        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try {
            try (var ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                UUID family = UUID.randomUUID();
                connection.createStatement().execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'Family')");

                for (String unit : new String[] {"unidade", "grama", "quilograma", "mililitro", "litro"}) {
                    insertProduct(connection, family, "😀😀", "other", unit);
                }
                insertProduct(connection, family, "Same", "other", "unidade");
                insertProduct(connection, family, "Same", "other", "unidade");
                var rows = connection.createStatement().executeQuery(
                        "SELECT count(*) FROM product WHERE name = 'Same' AND category = 'other' AND unit = 'unidade'");
                assertTrue(rows.next());
                assertEquals(2, rows.getInt(1));

                assertThrows(SQLException.class, () -> insertProduct(connection, null, "Name", "other", "unidade"));
                assertThrows(SQLException.class, () -> insertProduct(connection, UUID.randomUUID(), "Name", "other", "unidade"));
                assertThrows(SQLException.class, () -> insertProduct(connection, family, null, "other", "unidade"));
                assertThrows(SQLException.class, () -> insertProduct(connection, family, "Name", null, "unidade"));
                assertThrows(SQLException.class, () -> insertProduct(connection, family, "Name", "other", null));
                assertThrows(SQLException.class, () -> insertProduct(connection, family, "😀", "other", "unidade"));
                assertThrows(SQLException.class, () -> insertProduct(connection, family, "😀".repeat(51), "other", "unidade"));
                assertThrows(SQLException.class, () -> insertProduct(connection, family, "Name", "x", "unidade"));
                assertThrows(SQLException.class, () -> insertProduct(connection, family, "Name", "😀".repeat(51), "unidade"));
                assertThrows(SQLException.class, () -> insertProduct(connection, family, "Name", "other", "pacote"));
                for (String category : new String[] {"Category", "Other", "Food", " other"}) {
                    assertThrows(SQLException.class, () -> insertProduct(connection, family, "Name", category, "unidade"));
                }
            }
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    @Test
    void gtinMappingHasKeyCheckAndCascadesWithTheProduct() throws SQLException {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "product_catalog_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        UUID family = UUID.randomUUID();
        UUID product = UUID.randomUUID();

        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try (var ignored = startApplication(url, username, password);
                Connection connection = DriverManager.getConnection(url, username, password)) {
            var sql = connection.createStatement();
            sql.execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'Family')");
            sql.execute("INSERT INTO product (id, family_id, name, category, unit) VALUES ('" + product + "', '"
                    + family + "', 'Rice', 'other', 'unidade')");
            String insert = "INSERT INTO receipt_gtin_mapping (family_id, gtin, product_id) VALUES ('" + family
                    + "', '%s', '%s')";
            sql.execute(insert.formatted("07890000000017", product));
            assertThrows(SQLException.class, () -> sql.execute(insert.formatted("07890000000017", product)));
            assertThrows(SQLException.class, () -> sql.execute(insert.formatted("7890000000017", product)));
            assertThrows(SQLException.class, () -> sql.execute(insert.formatted("0789000000001A", product)));
            assertThrows(SQLException.class,
                    () -> sql.execute(insert.formatted("07890000000031", UUID.randomUUID())));
            sql.execute("DELETE FROM product WHERE id = '" + product + "'");
            var rows = sql.executeQuery("SELECT count(*) FROM receipt_gtin_mapping WHERE family_id = '" + family + "'");
            assertTrue(rows.next());
            assertEquals(0, rows.getInt(1));
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    @Test
    void upgradesAndRestartsWithoutLosingExistingData() throws SQLException {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "product_catalog_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        UUID family = UUID.randomUUID();
        UUID member = UUID.randomUUID();

        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try {
            try (var ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var sql = connection.createStatement();
                sql.execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'Family')");
                sql.execute("INSERT INTO family_member (id, family_id, name) VALUES ('" + member + "', '"
                        + family + "', 'Member')");
                sql.execute("DROP TABLE IF EXISTS purchase_item");
                sql.execute("DROP TABLE IF EXISTS purchase");
                sql.execute("DROP TABLE IF EXISTS shopping_list_item");
                sql.execute("DROP TABLE IF EXISTS pantry_adjustment");
                sql.execute("DROP TABLE IF EXISTS pantry_removal");
                sql.execute("DROP TABLE IF EXISTS shopping_suggestion_dismissal");
                sql.execute("DROP TABLE IF EXISTS receipt_description_mapping");
                sql.execute("DROP TABLE IF EXISTS receipt_gtin_mapping");
                sql.execute("DROP TABLE IF EXISTS product");
            }

            try (var ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                insertProduct(connection, family, "Name", "other", "litro");
            }

            try (var ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var sql = connection.createStatement();
                var rows = sql.executeQuery("SELECT count(*) FROM family_member WHERE id = '" + member
                        + "' AND family_id = '" + family + "'");
                assertTrue(rows.next());
                assertEquals(1, rows.getInt(1));
                rows = sql.executeQuery("SELECT count(*) FROM product WHERE family_id = '" + family + "'");
                assertTrue(rows.next());
                assertEquals(1, rows.getInt(1));
            }
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    @Test
    void convertsFreeTextCategoriesOnceAndIdempotently() throws SQLException {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "product_catalog_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        UUID family = UUID.randomUUID();
        String[][] cases = {
            {"Hortifruti", "produce"}, {"  PRODUCE ", "produce"}, {"Açougue e Peixaria", "meat_seafood"},
            {"meat & seafood", "meat_seafood"}, {"Laticínios, ovos e frios", "dairy_eggs_deli"},
            {"Dairy, Eggs & Deli", "dairy_eggs_deli"}, {"padaria", "bakery"}, {"Mercearia", "pantry_staples"},
            {"Pantry Staples", "pantry_staples"}, {"BEBIDAS", "beverages"}, {"Beverages", "beverages"},
            {"Congelados", "frozen"}, {"Salgadinhos, biscoitos e doces", "snacks_sweets"}, {"Snacks & Sweets", "snacks_sweets"},
            {"Limpeza", "cleaning"}, {"cleaning", "cleaning"}, {"Higiene e Beleza", "personal_care"},
            {"Personal Care", "personal_care"}, {"Bebê", "baby"}, {"baby", "baby"}, {"Pet", "pet"},
            {"Outros", "other"}, {"Other", "other"}, {"Food", "other"}, {"Drinks", "other"}, {"Fruit", "other"},
            {"Hortifruti e frutas", "other"},
        };

        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try {
            try (var ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var sql = connection.createStatement();
                sql.execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'Family')");
                sql.execute("ALTER TABLE product DROP CONSTRAINT ck_product_category");
                for (int i = 0; i < cases.length; i++) {
                    insertProduct(connection, family, String.format("P%02d", i), cases[i][0], "unidade");
                }
            }
            for (int start = 0; start < 2; start++) {
                try (var ignored = startApplication(url, username, password);
                        Connection connection = DriverManager.getConnection(url, username, password)) {
                    var rows = connection.createStatement().executeQuery("SELECT category FROM product ORDER BY name");
                    for (String[] item : cases) {
                        assertTrue(rows.next());
                        assertEquals(item[1], rows.getString(1), item[0]);
                    }
                    assertThrows(SQLException.class, () -> insertProduct(connection, family, "Name", "Food", "unidade"));
                }
            }
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    @Test
    void productPhotoTablesAreGoneAndMigrationV18CanBeReapplied() throws Exception {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "product_catalog_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;

        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try {
            try (var ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                for (String table : new String[] {"product_photo", "photo_search_cache", "photo_search_attempt"}) {
                    var rows = connection.createStatement().executeQuery(
                            "SELECT count(*) FROM information_schema.tables WHERE table_schema = '" + schema
                                    + "' AND table_name = '" + table + "'");
                    assertTrue(rows.next());
                    assertEquals(0, rows.getInt(1), table);
                }
                String migration = new String(getClass().getResourceAsStream(
                        "/db/migration/V18__remove_product_photos.sql").readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
                connection.createStatement().execute(migration);
                connection.createStatement().execute(migration);
            }
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    private void insertProduct(Connection connection, UUID family, String name, String category, String unit)
            throws SQLException {
        try (var statement = connection.prepareStatement(
                "INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)")) {
            statement.setObject(1, UUID.randomUUID());
            statement.setObject(2, family);
            statement.setString(3, name);
            statement.setString(4, category);
            statement.setString(5, unit);
            statement.executeUpdate();
        }
    }

    private TestMigrations.Initialized startApplication(String url, String username, String password) {
        return TestMigrations.reinitialize(url, username, password);
    }
}
