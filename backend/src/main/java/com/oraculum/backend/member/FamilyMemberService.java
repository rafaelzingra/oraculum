package com.oraculum.backend.member;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FamilyMemberService {
    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
    private static final LocalDate MIN_BIRTH_DATE = LocalDate.of(1900, 1, 1);

    private final FamilyMemberRepository memberRepository;
    private final FamilyRepository familyRepository;
    private final Clock clock;

    @Autowired
    public FamilyMemberService(FamilyMemberRepository memberRepository,
                               FamilyRepository familyRepository) {
        this(memberRepository, familyRepository, Clock.system(ZONE));
    }

    FamilyMemberService(FamilyMemberRepository memberRepository, FamilyRepository familyRepository,
                        Clock clock) {
        this.memberRepository = memberRepository;
        this.familyRepository = familyRepository;
        this.clock = clock;
    }

    @Transactional
    public FamilyMember create(UUID userId, String requestedName, String requestedGender) {
        Family family = requireFamily(userId);
        String name = requestedName == null ? "" : requestedName.trim();
        if (name.length() < 2 || name.length() > 50) {
            throw new FamilyOperationException("member.invalid_name", false);
        }
        Gender gender = requestedGender == null ? Gender.UNSPECIFIED : parseGender(requestedGender);
        return memberRepository.create(family.id(), name, false, gender);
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
            throw new FamilyOperationException("member.invalid_name", false);
        }
        if (!memberRepository.updateName(memberId, family.id(), name)) {
            throw new FamilyOperationException("member.not_found", false);
        }
        return memberRepository.findByIdAndFamilyId(memberId, family.id())
                .orElseThrow(() -> new IllegalStateException("Falha ao atualizar o membro."));
    }

    @Transactional
    public FamilyMember updateBirthDate(UUID userId, UUID memberId, String requested) {
        Family family = requireFamily(userId);
        LocalDate birthDate = parseBirthDate(requested);
        if (!memberRepository.updateBirthDate(memberId, family.id(), birthDate)) {
            throw new FamilyOperationException("member.not_found", false);
        }
        return memberRepository.findByIdAndFamilyId(memberId, family.id())
                .orElseThrow(() -> new IllegalStateException("Falha ao atualizar o membro."));
    }

    @Transactional
    public FamilyMember updateGender(UUID userId, UUID memberId, String requested) {
        Family family = requireFamily(userId);
        Gender gender = parseGender(requested);
        if (!memberRepository.updateGender(memberId, family.id(), gender)) {
            throw new FamilyOperationException("member.not_found", false);
        }
        return memberRepository.findByIdAndFamilyId(memberId, family.id())
                .orElseThrow(() -> new IllegalStateException("Falha ao atualizar o membro."));
    }

    private Gender parseGender(String requested) {
        if (requested == null) throw new InvalidGenderException();
        try {
            return Gender.valueOf(requested);
        } catch (IllegalArgumentException exception) {
            throw new InvalidGenderException();
        }
    }

    private LocalDate parseBirthDate(String requested) {
        if (requested == null) return null;
        LocalDate date;
        try {
            date = LocalDate.parse(requested);
        } catch (DateTimeParseException exception) {
            throw new InvalidBirthDateException();
        }
        if (date.isBefore(MIN_BIRTH_DATE) || date.isAfter(LocalDate.now(clock))) {
            throw new InvalidBirthDateException();
        }
        return date;
    }

    @Transactional
    public FamilyMember updateResponsible(UUID userId, UUID memberId, Boolean responsible) {
        Family family = requireFamily(userId);
        familyRepository.lockFamily(family.id());
        if (responsible == null) {
            throw new FamilyOperationException("member.invalid_responsibility", false);
        }
        if (!memberRepository.updateResponsible(memberId, family.id(), responsible)) {
            throw new FamilyOperationException("member.not_found", false);
        }
        return memberRepository.findByIdAndFamilyId(memberId, family.id())
                .orElseThrow(() -> new IllegalStateException("Falha ao atualizar o membro."));
    }

    @Transactional
    public void delete(UUID userId, UUID memberId) {
        Family family = requireFamily(userId);
        familyRepository.lockFamily(family.id());
        if (!memberRepository.delete(memberId, family.id())) {
            throw new FamilyOperationException("member.not_found", false);
        }
    }

    @Transactional
    public List<FamilyMember> selectPrimary(UUID userId, UUID memberId) {
        Family family = requireFamily(userId);
        familyRepository.lockFamily(family.id());
        FamilyMember member = memberRepository.findByIdAndFamilyId(memberId, family.id())
                .orElseThrow(() -> new FamilyOperationException("member.not_found", false));
        if (!member.responsible()) {
            throw new FamilyOperationException("member.not_responsible", false);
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
        return family.orElseThrow(() -> new FamilyOperationException("family.not_found", true));
    }
}
