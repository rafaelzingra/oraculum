package com.oraculum.backend.purchase;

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
class PurchaseSchemaIntegrationTest {
    @Test
    void initializesAndUpgradesWithFamilyConstraints() throws SQLException {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "purchase_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        UUID family = UUID.randomUUID();
        UUID otherFamily = UUID.randomUUID();
        UUID store = UUID.randomUUID();
        UUID otherStore = UUID.randomUUID();
        UUID product = UUID.randomUUID();
        UUID otherProduct = UUID.randomUUID();
        UUID purchase = UUID.randomUUID();
        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try {
            try (ConfigurableApplicationContext ignored = start(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var sql = connection.createStatement();
                sql.execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'First'), ('"
                        + otherFamily + "', 'Second')");
                sql.execute("INSERT INTO store (id, family_id, name) VALUES ('" + store + "', '" + family
                        + "', 'Store'), ('" + otherStore + "', '" + otherFamily + "', 'Store')");
                sql.execute("INSERT INTO product (id, family_id, name, category, unit) VALUES ('" + product
                        + "', '" + family + "', 'Milk', 'dairy_eggs_deli', 'litro'), ('" + otherProduct
                        + "', '" + otherFamily + "', 'Milk', 'dairy_eggs_deli', 'litro')");
                sql.execute("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES ('" + purchase
                        + "', '" + family + "', '2026-01-01', '" + store + "')");
                assertThrows(SQLException.class, () -> sql.execute("INSERT INTO purchase (id, family_id, purchase_date, store_id) VALUES ('"
                        + UUID.randomUUID() + "', '" + family + "', '2026-01-01', '" + otherStore + "')"));
                insertItem(connection, family, purchase, product, 0, "1.500", "0.00");
                assertThrows(SQLException.class, () -> insertItem(connection, family, purchase, otherProduct, 1, "1", "1"));
                assertThrows(SQLException.class, () -> insertItem(connection, otherFamily, purchase, otherProduct, 1, "1", "1"));
                assertThrows(SQLException.class, () -> insertItem(connection, family, purchase, product, 1, "0", "1"));
                assertThrows(SQLException.class, () -> insertItem(connection, family, purchase, product, 1, "1", "-0.01"));
                assertThrows(SQLException.class, () -> insertItem(connection, family, purchase, product, 1, "NaN", "1"));
                assertThrows(SQLException.class, () -> insertItem(connection, family, purchase, product, 1, "1", "NaN"));
                var pantry = sql.executeQuery("SELECT count(*) FROM information_schema.tables WHERE table_schema = current_schema() AND table_name LIKE 'pantry%'");
                assertTrue(pantry.next());
                assertEquals(1, pantry.getInt(1));
            }
            try (ConfigurableApplicationContext ignored = start(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var rows = connection.createStatement().executeQuery("SELECT count(*) FROM purchase_item WHERE family_id = '" + family + "'");
                assertTrue(rows.next());
                assertEquals(1, rows.getInt(1));
                connection.createStatement().execute("DROP TABLE purchase_item");
                connection.createStatement().execute("DROP TABLE purchase");
            }
            try (ConfigurableApplicationContext ignored = start(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var rows = connection.createStatement().executeQuery("SELECT count(*) FROM store WHERE family_id = '" + family + "'");
                assertTrue(rows.next());
                assertEquals(1, rows.getInt(1));
                connection.createStatement().execute("SELECT * FROM purchase");
                connection.createStatement().execute("SELECT * FROM purchase_item");
            }
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    private void insertItem(Connection connection, UUID family, UUID purchase, UUID product, int order, String quantity, String price)
            throws SQLException {
        try (var statement = connection.prepareStatement("INSERT INTO purchase_item "
                + "(id, family_id, purchase_id, product_id, item_order, unit, quantity, unit_price) VALUES (?, ?, ?, ?, ?, 'litro', ?::numeric, ?::numeric)")) {
            statement.setObject(1, UUID.randomUUID());
            statement.setObject(2, family);
            statement.setObject(3, purchase);
            statement.setObject(4, product);
            statement.setInt(5, order);
            statement.setString(6, quantity);
            statement.setString(7, price);
            statement.executeUpdate();
        }
    }

    private ConfigurableApplicationContext start(String url, String username, String password) {
        return new SpringApplicationBuilder(BackendApplication.class)
                .run("--server.port=0", "--spring.datasource.url=" + url,
                        "--spring.datasource.username=" + username, "--spring.datasource.password=" + password);
    }
}
