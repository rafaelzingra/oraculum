package com.oraculum.backend.family;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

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
