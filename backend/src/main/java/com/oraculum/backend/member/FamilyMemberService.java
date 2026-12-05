package com.oraculum.backend.member;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyRepository;
import org.springframework.stereotype.Service;

@Service
public class FamilyMemberService {
    private final FamilyMemberRepository memberRepository;
    private final FamilyRepository familyRepository;

    public FamilyMemberService(FamilyMemberRepository memberRepository,
                               FamilyRepository familyRepository) {
        this.memberRepository = memberRepository;
        this.familyRepository = familyRepository;
    }

    public FamilyMember create(UUID userId, String requestedName) {
        Family family = requireFamily(userId);
        String name = requestedName == null ? "" : requestedName.trim();
        if (name.length() < 2 || name.length() > 50) {
            throw new IllegalArgumentException("Nome de membro inválido.");
        }
        return memberRepository.create(family.id(), name, false);
    }

    public List<FamilyMember> list(UUID userId) {
        Family family = requireFamily(userId);
        return memberRepository.findByFamilyId(family.id());
    }

    public FamilyMember updateResponsible(UUID userId, UUID memberId, Boolean responsible) {
        Family family = requireFamily(userId);
        if (responsible == null) {
            throw new IllegalArgumentException("Responsabilidade inválida.");
        }
        if (!memberRepository.updateResponsible(memberId, family.id(), responsible)) {
            throw new IllegalArgumentException("Membro não encontrado na família atual.");
        }
        return memberRepository.findByIdAndFamilyId(memberId, family.id())
                .orElseThrow(() -> new IllegalStateException("Falha ao atualizar o membro."));
    }

    public void delete(UUID userId, UUID memberId) {
        Family family = requireFamily(userId);
        if (!memberRepository.delete(memberId, family.id())) {
            throw new IllegalArgumentException("Membro não encontrado na família atual.");
        }
    }

    private Family requireFamily(UUID userId) {
        Optional<Family> family = familyRepository.findByUserId(userId);
        return family.orElseThrow(() -> new IllegalStateException("Família não encontrada."));
    }
}
