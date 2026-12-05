package com.oraculum.backend.family;

import java.util.Optional;
import java.util.UUID;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FamilyService {
    private final FamilyRepository familyRepository;

    public FamilyService(FamilyRepository familyRepository) {
        this.familyRepository = familyRepository;
    }

    @Transactional
    public Family create(UUID userId, String requestedName) {
        String name = requestedName == null ? "" : requestedName.trim();
        if (name.length() < 2 || name.length() > 50) {
            throw new IllegalArgumentException("Nome de família inválido.");
        }
        if (familyRepository.existsByUserId(userId)) {
            throw new IllegalStateException("Usuário já possui uma família.");
        }

        UUID familyId = UUID.randomUUID();
        try {
            familyRepository.create(familyId, name);
            familyRepository.associate(userId, familyId);
        } catch (DuplicateKeyException exception) {
            throw new IllegalStateException("Usuário já possui uma família.", exception);
        }

        return familyRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalStateException("Falha ao persistir a família."));
    }

    public Optional<Family> findByUserId(UUID userId) {
        return familyRepository.findByUserId(userId);
    }
}
