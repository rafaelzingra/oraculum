package com.oraculum.backend.federated;

import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.auth.AuthValidator;
import com.oraculum.backend.auth.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FederatedIdentityService {
    private final FederatedIdentityRepository federatedRepository;
    private final UserRepository userRepository;
    private final AuthValidator authValidator;

    @Autowired
    public FederatedIdentityService(FederatedIdentityRepository federatedRepository,
                                    UserRepository userRepository,
                                    AuthValidator authValidator) {
        this.federatedRepository = federatedRepository;
        this.userRepository = userRepository;
        this.authValidator = authValidator;
    }

    @Transactional
    public UUID resolve(String provider, String providerSubject, String email, boolean emailVerified) {
        Optional<UUID> existing = federatedRepository.findAccountId(provider, providerSubject);
        if (existing.isPresent()) {
            return existing.get();
        }

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Dados federados insuficientes.");
        }

        String normalizedEmail = authValidator.normalizeEmail(email);
        if (!authValidator.isValidEmail(normalizedEmail)) {
            throw new IllegalArgumentException("Dados federados insuficientes.");
        }

        Optional<com.oraculum.backend.auth.User> account = userRepository.findByEmail(normalizedEmail);
        if (account.isPresent()) {
            if (!emailVerified) {
                throw new IllegalArgumentException("Email federado não confirmado.");
            }
            UUID accountId = account.get().id();
            federatedRepository.link(provider, providerSubject, accountId);
            return accountId;
        }

        if (!emailVerified) {
            throw new IllegalArgumentException("Email federado não confirmado.");
        }

        UUID accountId = UUID.randomUUID();
        userRepository.create(accountId, normalizedEmail, null);
        federatedRepository.link(provider, providerSubject, accountId);
        return accountId;
    }
}
