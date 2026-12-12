package com.oraculum.backend.pantry;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.UUID;

import com.oraculum.backend.BackendApplication;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;

@Tag("integration")
class PantrySchemaIntegrationTest {
    @Test
    void initializesIdempotentlyAndPreservesFamilyScopedEntries() throws SQLException {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "pantry_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        UUID family = UUID.randomUUID();
        UUID otherFamily = UUID.randomUUID();
        UUID product = UUID.randomUUID();
        UUID otherProduct = UUID.randomUUID();
        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try {
            try (ConfigurableApplicationContext ignored = start(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var sql = connection.createStatement();
                sql.execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'First'), ('"
                        + otherFamily + "', 'Second')");
                sql.execute("INSERT INTO product (id, family_id, name, category, unit) VALUES ('" + product
                        + "', '" + family + "', 'Milk', 'dairy_eggs_deli', 'litro'), ('" + otherProduct
                        + "', '" + otherFamily + "', 'Milk', 'dairy_eggs_deli', 'litro')");
                insertEntry(connection, family, product, "999999.999");
                assertThrows(SQLException.class, () -> insertEntry(connection, family, otherProduct, "1"));
                assertThrows(SQLException.class, () -> insertEntry(connection, family, product, "0"));
                assertThrows(SQLException.class, () -> insertEntry(connection, family, product, "-0.001"));
                assertThrows(SQLException.class, () -> insertEntry(connection, family, product, "1000000"));
                var rows = sql.executeQuery("SELECT count(*), min(quantity),"
                        + " count(*) FILTER (WHERE created_at IS NOT NULL)"
                        + " FROM pantry_entry WHERE family_id = '" + family + "'");
                assertTrue(rows.next());
                assertEquals(1, rows.getInt(1));
                assertEquals("999999.999", rows.getBigDecimal(2).toPlainString());
                assertEquals(1, rows.getInt(3));
            }
            try (ConfigurableApplicationContext ignored = start(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var rows = connection.createStatement().executeQuery(
                        "SELECT count(*) FROM pantry_entry WHERE family_id = '" + family + "'");
                assertTrue(rows.next());
                assertEquals(1, rows.getInt(1));
                connection.createStatement().execute("SELECT * FROM purchase");
                connection.createStatement().execute("SELECT * FROM shopping_list_item");
            }
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    private void insertEntry(Connection connection, UUID family, UUID product, String quantity) throws SQLException {
        try (var statement = connection.prepareStatement(
                "INSERT INTO pantry_entry (id, family_id, product_id, quantity) VALUES (?, ?, ?, ?::numeric)")) {
            statement.setObject(1, UUID.randomUUID());
            statement.setObject(2, family);
            statement.setObject(3, product);
            statement.setString(4, quantity);
            statement.executeUpdate();
        }
    }

    private ConfigurableApplicationContext start(String url, String username, String password) {
        return new SpringApplicationBuilder(BackendApplication.class)
                .run("--server.port=0", "--spring.datasource.url=" + url,
                        "--spring.datasource.username=" + username, "--spring.datasource.password=" + password);
    }
}
