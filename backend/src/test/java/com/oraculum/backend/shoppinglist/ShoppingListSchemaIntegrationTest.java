package com.oraculum.backend.shoppinglist;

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
class ShoppingListSchemaIntegrationTest {

    @Test
    void createsConstraintsAndSurvivesSchemaReinitialization() throws SQLException {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "shopping_list_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        UUID family = UUID.randomUUID();
        UUID otherFamily = UUID.randomUUID();
        UUID product = UUID.randomUUID();

        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try {
            try (ConfigurableApplicationContext ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var statement = connection.createStatement();
                statement.execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'Family')");
                statement.execute("INSERT INTO family (id, name) VALUES ('" + otherFamily + "', 'Other')");
                insertProduct(connection, product, family);
                insertItem(connection, family, product, "completed");
                assertEquals(1, countItems(connection, family));

                assertThrows(SQLException.class, () -> insertItem(connection, family, product, "necessary"));
                assertThrows(SQLException.class, () -> insertItem(connection, otherFamily, product, "necessary"));
                assertThrows(SQLException.class, () -> insertItem(connection, family, product, "invalid"));
            }

            try (ConfigurableApplicationContext ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                assertEquals(1, countItems(connection, family));
                var rows = connection.createStatement().executeQuery(
                        "SELECT status FROM shopping_list_item WHERE family_id = '" + family + "'");
                assertTrue(rows.next());
                assertEquals("completed", rows.getString("status"));
            }
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    private void insertProduct(Connection connection, UUID product, UUID family) throws SQLException {
        try (var statement = connection.prepareStatement(
                "INSERT INTO product (id, family_id, name, category, unit) VALUES (?, ?, ?, ?, ?)")) {
            statement.setObject(1, product);
            statement.setObject(2, family);
            statement.setString(3, "Milk");
            statement.setString(4, "dairy_eggs_deli");
            statement.setString(5, "litro");
            statement.executeUpdate();
        }
    }

    private void insertItem(Connection connection, UUID family, UUID product, String status) throws SQLException {
        try (var statement = connection.prepareStatement(
                "INSERT INTO shopping_list_item (id, family_id, product_id, status) VALUES (?, ?, ?, ?)")) {
            statement.setObject(1, UUID.randomUUID());
            statement.setObject(2, family);
            statement.setObject(3, product);
            statement.setString(4, status);
            statement.executeUpdate();
        }
    }

    private int countItems(Connection connection, UUID family) throws SQLException {
        var rows = connection.createStatement().executeQuery(
                "SELECT count(*) FROM shopping_list_item WHERE family_id = '" + family + "'");
        assertTrue(rows.next());
        return rows.getInt(1);
    }

    private ConfigurableApplicationContext startApplication(String url, String username, String password) {
        return new SpringApplicationBuilder(BackendApplication.class)
                .run("--server.port=0", "--spring.datasource.url=" + url,
                        "--spring.datasource.username=" + username, "--spring.datasource.password=" + password);
    }
}
