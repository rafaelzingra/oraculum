package com.oraculum.backend.member;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyRepository;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class FamilyMemberGenderServiceTest {
    private final FamilyMemberRepository repository = mock(FamilyMemberRepository.class);
    private final FamilyRepository familyRepository = mock(FamilyRepository.class);
    private final FamilyMemberService service = new FamilyMemberService(repository, familyRepository);
    private final UUID userId = UUID.randomUUID();
    private final UUID familyId = UUID.randomUUID();

    @Test
    void rejectsInvalidGenderWithoutWriting() {
        when(familyRepository.findByUserId(userId)).thenReturn(Optional.of(new Family(familyId, "Family", null)));
        assertThrows(InvalidGenderException.class, () -> service.create(userId, "Ana", "X"));
        assertThrows(InvalidGenderException.class, () -> service.updateGender(userId, UUID.randomUUID(), null));
        assertThrows(InvalidGenderException.class, () -> service.updateGender(userId, UUID.randomUUID(), "male"));
        verify(repository, never()).create(any(), any(), org.mockito.ArgumentMatchers.anyBoolean(), any());
        verify(repository, never()).updateGender(any(), any(), any());
    }
}
