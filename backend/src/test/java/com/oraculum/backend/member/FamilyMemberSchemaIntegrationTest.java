package com.oraculum.backend.member;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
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
class FamilyMemberSchemaIntegrationTest {

    @Test
    void initializesEmptyDatabaseWithSafeDefaultAndConstraints() throws SQLException {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "family_management_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;

        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try {
            try (ConfigurableApplicationContext ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var sql = connection.createStatement();
                UUID familyId = UUID.randomUUID();
                UUID memberId = UUID.randomUUID();
                sql.execute("INSERT INTO family (id, name) VALUES ('" + familyId + "', 'Family')");
                sql.execute("INSERT INTO family_member (id, family_id, name) VALUES ('" + memberId
                        + "', '" + familyId + "', 'Member')");
                var rows = sql.executeQuery("SELECT primary_responsible FROM family_member WHERE id = '" + memberId + "'");
                assertTrue(rows.next());
                assertFalse(rows.getBoolean(1));
                assertThrows(SQLException.class, () -> sql.executeUpdate(
                        "UPDATE family_member SET primary_responsible = TRUE WHERE id = '" + memberId + "'"));
            }
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    @Test
    void upgradesAndRestartsWithoutLosingMembersOrPrimary() throws SQLException {
        String baseUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:5432/oraculum");
        String username = System.getenv().getOrDefault("DB_USERNAME", "oraculum");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "oraculum");
        String schema = "family_management_" + UUID.randomUUID().toString().replace("-", "");
        String url = baseUrl + (baseUrl.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        UUID familyId = UUID.randomUUID();
        UUID firstId = UUID.randomUUID();
        UUID secondId = UUID.randomUUID();

        try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
            admin.createStatement().execute("CREATE SCHEMA " + schema);
        }
        try {
            try (Connection connection = DriverManager.getConnection(url, username, password)) {
                var sql = connection.createStatement();
                sql.execute("CREATE TABLE family (id UUID PRIMARY KEY, name VARCHAR(50) NOT NULL, "
                        + "created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP)");
                sql.execute("CREATE TABLE family_member (id UUID PRIMARY KEY, family_id UUID NOT NULL "
                        + "REFERENCES family(id), name VARCHAR(50) NOT NULL, "
                        + "responsible BOOLEAN NOT NULL DEFAULT FALSE, "
                        + "created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP)");
                sql.execute("INSERT INTO family (id, name) VALUES ('" + familyId + "', 'Family')");
                sql.execute("INSERT INTO family_member (id, family_id, name, responsible) VALUES "
                        + "('" + firstId + "', '" + familyId + "', 'First', TRUE), "
                        + "('" + secondId + "', '" + familyId + "', 'Second', TRUE)");
            }

            try (ConfigurableApplicationContext ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var sql = connection.createStatement();
                var rows = sql.executeQuery("SELECT count(*) FROM family_member WHERE responsible AND NOT primary_responsible");
                assertTrue(rows.next());
                assertEquals(2, rows.getInt(1));
                sql.executeUpdate("UPDATE family_member SET primary_responsible = TRUE WHERE id = '" + firstId + "'");
                assertThrows(SQLException.class, () -> sql.executeUpdate(
                        "UPDATE family_member SET primary_responsible = TRUE WHERE id = '" + secondId + "'"));
                assertThrows(SQLException.class, () -> sql.executeUpdate(
                        "UPDATE family_member SET responsible = FALSE WHERE id = '" + firstId + "'"));
            }

            try (ConfigurableApplicationContext ignored = startApplication(url, username, password);
                    Connection connection = DriverManager.getConnection(url, username, password)) {
                var rows = connection.createStatement().executeQuery(
                        "SELECT id, responsible, primary_responsible FROM family_member ORDER BY name");
                assertTrue(rows.next());
                assertEquals(firstId, rows.getObject("id", UUID.class));
                assertTrue(rows.getBoolean("responsible"));
                assertTrue(rows.getBoolean("primary_responsible"));
                assertTrue(rows.next());
                assertEquals(secondId, rows.getObject("id", UUID.class));
                assertTrue(rows.getBoolean("responsible"));
                assertFalse(rows.getBoolean("primary_responsible"));
                assertFalse(rows.next());
            }
        } finally {
            try (Connection admin = DriverManager.getConnection(baseUrl, username, password)) {
                admin.createStatement().execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }

    private ConfigurableApplicationContext startApplication(String url, String username, String password) {
        return new SpringApplicationBuilder(BackendApplication.class)
                .run("--server.port=0", "--spring.datasource.url=" + url,
                        "--spring.datasource.username=" + username, "--spring.datasource.password=" + password);
    }
}
