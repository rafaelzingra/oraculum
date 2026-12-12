package com.oraculum.backend.family;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FamilyInvitationService {
    /** Grill Q4: no máximo 2 usuários por família. */
    static final int MAX_USERS = 2;

    private final FamilyRepository families;
    private final FamilyInvitationRepository invitations;

    public FamilyInvitationService(FamilyRepository families, FamilyInvitationRepository invitations) {
        this.families = families;
        this.invitations = invitations;
    }

    public record GeneratedInvitation(String token, OffsetDateTime expiresAt) {
    }

    /** Trava a família, recusa com 2 usuários e troca o convite ativo por um novo (FR-005, FR-009). */
    @Transactional
    public GeneratedInvitation generate(UUID userId) {
        Family family = familyOf(userId);
        families.lockFamily(family.id());
        if (invitations.countUsers(family.id()) >= MAX_USERS) {
            throw InvitationException.familyFull();
        }
        invitations.revokeActive(family.id());
        String token = InvitationToken.generate();
        OffsetDateTime expiresAt = invitations.insert(family.id(), InvitationToken.hash(token), userId);
        return new GeneratedInvitation(token, expiresAt);
    }

    public record OpenedInvitation(String familyName, OffsetDateTime expiresAt) {
    }

    /** Pública: só o nome da família e a validade; qualquer convite que não vale tem a mesma resposta (FR-010). */
    public OpenedInvitation lookup(String token) {
        return invitations.findValid(InvitationToken.hash(token), false)
                .map(invitation -> new OpenedInvitation(invitation.familyName(), invitation.expiresAt()))
                .orElseThrow(InvitationException::invalid);
    }

    /**
     * Aceitação atômica (Solutions, Transações): trava a família do convite, relê o convite com lock, confere
     * família do usuário e limite, cria o vínculo e consome o convite. A segunda aceitação concorrente encontra o
     * convite já usado.
     */
    @Transactional
    public Family accept(UUID userId, String token) {
        String hash = InvitationToken.hash(token);
        UUID familyId = invitations.findValid(hash, false).orElseThrow(InvitationException::invalid).familyId();
        families.lockFamily(familyId);
        FamilyInvitationRepository.ValidInvitation invitation = invitations.findValid(hash, true)
                .orElseThrow(InvitationException::invalid);
        if (families.existsByUserId(userId)) {
            throw InvitationException.alreadyInFamily();
        }
        if (invitations.countUsers(invitation.familyId()) >= MAX_USERS) {
            throw InvitationException.familyFull();
        }
        try {
            families.associate(userId, invitation.familyId());
        } catch (DuplicateKeyException exception) {
            throw InvitationException.alreadyInFamily();
        }
        invitations.markAccepted(invitation.id(), userId);
        return families.findByUserId(userId).orElseThrow(() -> new IllegalStateException("Falha ao associar a família."));
    }

    /** Invalida o convite ativo; sem convite ativo não faz nada (US3, idempotente). */
    @Transactional
    public void revokeActive(UUID userId) {
        Family family = familyOf(userId);
        families.lockFamily(family.id());
        invitations.revokeActive(family.id());
    }

    public Optional<OffsetDateTime> activeExpiry(UUID userId) {
        return invitations.activeExpiry(familyOf(userId).id());
    }

    public List<String> userEmails(UUID userId) {
        return invitations.userEmails(familyOf(userId).id());
    }

    private Family familyOf(UUID userId) {
        return families.findByUserId(userId).orElseThrow(InvitationException::familyNotFound);
    }
}
