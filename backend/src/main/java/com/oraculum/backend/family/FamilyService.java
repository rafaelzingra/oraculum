package com.oraculum.backend.family;

import java.util.Optional;
import java.util.UUID;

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
            throw new FamilyOperationException("Nome de família inválido.", false);
        }
        if (familyRepository.existsByUserId(userId)) {
            throw new FamilyOperationException("Usuário já possui uma família.", true);
        }

        UUID familyId = UUID.randomUUID();
        familyRepository.create(familyId, name);
        familyRepository.associate(userId, familyId);

        return familyRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalStateException("Falha ao persistir a família."));
    }

    public Optional<Family> findByUserId(UUID userId) {
        return familyRepository.findByUserId(userId);
    }

    @Transactional
    public Family updateName(UUID userId, String requestedName) {
        String name = requestedName == null ? "" : requestedName.trim();
        if (name.length() < 2 || name.length() > 50) {
            throw new FamilyOperationException("Nome de família inválido.", false);
        }
        Family family = familyRepository.findByUserId(userId)
                .orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true));
        if (!familyRepository.updateName(family.id(), name)) {
            throw new IllegalStateException("Falha ao atualizar a família.");
        }
        return new Family(family.id(), name, family.createdAt());
    }
}
