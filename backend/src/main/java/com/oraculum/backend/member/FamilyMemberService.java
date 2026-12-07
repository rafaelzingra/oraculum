package com.oraculum.backend.member;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FamilyMemberService {
    private final FamilyMemberRepository memberRepository;
    private final FamilyRepository familyRepository;

    public FamilyMemberService(FamilyMemberRepository memberRepository,
                               FamilyRepository familyRepository) {
        this.memberRepository = memberRepository;
        this.familyRepository = familyRepository;
    }

    @Transactional
    public FamilyMember create(UUID userId, String requestedName) {
        Family family = requireFamily(userId);
        String name = requestedName == null ? "" : requestedName.trim();
        if (name.length() < 2 || name.length() > 50) {
            throw new FamilyOperationException("Nome de membro inválido.", false);
        }
        return memberRepository.create(family.id(), name, false);
    }

    public List<FamilyMember> list(UUID userId) {
        Family family = requireFamily(userId);
        return memberRepository.findByFamilyId(family.id());
    }

    @Transactional
    public FamilyMember updateName(UUID userId, UUID memberId, String requestedName) {
        Family family = requireFamily(userId);
        String name = requestedName == null ? "" : requestedName.trim();
        if (name.length() < 2 || name.length() > 50) {
            throw new FamilyOperationException("Nome de membro inválido.", false);
        }
        if (!memberRepository.updateName(memberId, family.id(), name)) {
            throw new FamilyOperationException("Membro não encontrado na família atual.", false);
        }
        return memberRepository.findByIdAndFamilyId(memberId, family.id())
                .orElseThrow(() -> new IllegalStateException("Falha ao atualizar o membro."));
    }

    @Transactional
    public FamilyMember updateResponsible(UUID userId, UUID memberId, Boolean responsible) {
        Family family = requireFamily(userId);
        familyRepository.lockFamily(family.id());
        if (responsible == null) {
            throw new FamilyOperationException("Responsabilidade inválida.", false);
        }
        if (!memberRepository.updateResponsible(memberId, family.id(), responsible)) {
            throw new FamilyOperationException("Membro não encontrado na família atual.", false);
        }
        return memberRepository.findByIdAndFamilyId(memberId, family.id())
                .orElseThrow(() -> new IllegalStateException("Falha ao atualizar o membro."));
    }

    @Transactional
    public void delete(UUID userId, UUID memberId) {
        Family family = requireFamily(userId);
        familyRepository.lockFamily(family.id());
        if (!memberRepository.delete(memberId, family.id())) {
            throw new FamilyOperationException("Membro não encontrado na família atual.", false);
        }
    }

    @Transactional
    public List<FamilyMember> selectPrimary(UUID userId, UUID memberId) {
        Family family = requireFamily(userId);
        familyRepository.lockFamily(family.id());
        FamilyMember member = memberRepository.findByIdAndFamilyId(memberId, family.id())
                .orElseThrow(() -> new FamilyOperationException("Membro não encontrado na família atual.", false));
        if (!member.responsible()) {
            throw new FamilyOperationException("O membro não é responsável.", false);
        }
        memberRepository.clearPrimary(family.id());
        if (!memberRepository.setPrimary(memberId, family.id())) {
            throw new IllegalStateException("Falha ao selecionar responsável principal.");
        }
        return memberRepository.findByFamilyId(family.id());
    }

    @Transactional
    public List<FamilyMember> clearPrimary(UUID userId) {
        Family family = requireFamily(userId);
        familyRepository.lockFamily(family.id());
        memberRepository.clearPrimary(family.id());
        return memberRepository.findByFamilyId(family.id());
    }

    private Family requireFamily(UUID userId) {
        Optional<Family> family = familyRepository.findByUserId(userId);
        return family.orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true));
    }
}
