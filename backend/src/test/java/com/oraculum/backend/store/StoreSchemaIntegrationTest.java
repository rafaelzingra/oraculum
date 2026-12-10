package com.oraculum.backend.store;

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
class StoreSchemaIntegrationTest {
    @Test
    void initializesAndUpgradesIdempotentlyWithoutLosingData() throws SQLException {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "store_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        UUID family = UUID.randomUUID();
        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try {
            try (ConfigurableApplicationContext ignored = start(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var sql = connection.createStatement();
                var encoding = sql.executeQuery("SHOW server_encoding");
                assertTrue(encoding.next());
                assertEquals("UTF8", encoding.getString(1));
                sql.execute("INSERT INTO family (id, name) VALUES ('" + family + "', 'Family')");
                insert(connection, family, "😀😀");
                assertThrows(SQLException.class, () -> insert(connection, null, "Name"));
                assertThrows(SQLException.class, () -> insert(connection, UUID.randomUUID(), "Name"));
                assertThrows(SQLException.class, () -> insert(connection, family, null));
                assertThrows(SQLException.class, () -> insert(connection, family, "😀"));
                assertThrows(SQLException.class, () -> insert(connection, family, "😀".repeat(51)));
                sql.execute("DROP TABLE purchase_item");
                sql.execute("DROP TABLE purchase");
                sql.execute("DROP TABLE store");
            }
            try (ConfigurableApplicationContext ignored = start(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                insert(connection, family, "😀😀");
                insert(connection, family, "😀😀");
            }
            try (ConfigurableApplicationContext ignored = start(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var rows = connection.createStatement().executeQuery("SELECT count(*) FROM store WHERE family_id = '" + family + "'");
                assertTrue(rows.next());
                assertEquals(2, rows.getInt(1));
            }
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    private void insert(Connection connection, UUID family, String name) throws SQLException {
        try (var statement = connection.prepareStatement("INSERT INTO store (id, family_id, name) VALUES (?, ?, ?)")) {
            statement.setObject(1, UUID.randomUUID());
            statement.setObject(2, family);
            statement.setString(3, name);
            statement.executeUpdate();
        }
    }

    private ConfigurableApplicationContext start(String url, String username, String password) {
        return new SpringApplicationBuilder(BackendApplication.class)
                .run("--server.port=0", "--spring.datasource.url=" + url,
                        "--spring.datasource.username=" + username, "--spring.datasource.password=" + password);
    }
}
