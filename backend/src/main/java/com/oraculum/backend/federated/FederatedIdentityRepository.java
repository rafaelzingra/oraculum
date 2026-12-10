package com.oraculum.backend.federated;

import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class FederatedIdentityRepository {
    private final JdbcTemplate jdbcTemplate;

    public FederatedIdentityRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<UUID> findAccountId(String provider, String providerSubject) {
        var accounts = jdbcTemplate.query("""
                SELECT account_id
                FROM federated_identity
                WHERE provider = ? AND provider_subject = ?
                """,
                (rs, rowNum) -> UUID.fromString(rs.getString("account_id")),
                provider, providerSubject);
        return accounts.stream().findFirst();
    }

    public void link(String provider, String providerSubject, UUID accountId) {
        jdbcTemplate.update("""
                INSERT INTO federated_identity (provider, provider_subject, account_id)
                VALUES (?, ?, ?::uuid)
                """, provider, providerSubject, accountId.toString());
    }
}
