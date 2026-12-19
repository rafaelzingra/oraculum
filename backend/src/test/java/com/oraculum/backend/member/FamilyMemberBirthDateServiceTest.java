package com.oraculum.backend.member;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyRepository;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class FamilyMemberBirthDateServiceTest {
    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");

    /** 2026-12-14T02:30Z ainda é 13/12 em Sao Paulo (UTC-3). */
    @Test
    void usesTheSaoPauloDayForFuture() {
        FamilyMemberRepository repository = mock(FamilyMemberRepository.class);
        FamilyRepository families = mock(FamilyRepository.class);
        UUID familyId = UUID.randomUUID();
        UUID memberId = UUID.randomUUID();
        Family family = new Family(familyId, "F", null);
        when(families.findByUserId(any())).thenReturn(Optional.of(family));
        when(repository.updateBirthDate(any(), any(), any())).thenReturn(true);
        when(repository.findByIdAndFamilyId(memberId, familyId)).thenReturn(Optional.of(
                new FamilyMember(memberId, familyId, "Ana", false, false, null, LocalDate.of(2026, 12, 13), Gender.UNSPECIFIED)));
        FamilyMemberService service = new FamilyMemberService(repository, families,
                Clock.fixed(Instant.parse("2026-12-14T02:30:00Z"), ZONE));

        assertEquals(LocalDate.of(2026, 12, 13),
                service.updateBirthDate(UUID.randomUUID(), memberId, "2026-12-13").birthDate());
        assertThrows(InvalidBirthDateException.class,
                () -> service.updateBirthDate(UUID.randomUUID(), memberId, "2026-12-14"));
    }
}
