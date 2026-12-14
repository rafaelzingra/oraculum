package com.oraculum.backend.member;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Tag;

@Tag("unit")
class FamilyMemberServiceTest {

    @Test
    void trimsAndValidatesMemberNameBeforeCreation() {
        FamilyMemberRepository repository = mock(FamilyMemberRepository.class);
        FamilyRepository familyRepository = mock(FamilyRepository.class);
        FamilyMemberService service = new FamilyMemberService(repository, familyRepository);
        UUID userId = UUID.randomUUID();
        UUID familyId = UUID.randomUUID();

        when(familyRepository.findByUserId(userId)).thenReturn(Optional.of(
                new Family(familyId, "Family", null)));
        when(repository.create(familyId, "Ana Silva", false)).thenReturn(
                new FamilyMember(UUID.randomUUID(), familyId, "Ana Silva", false, false, null, null));

        FamilyMember member = service.create(userId, "  Ana Silva  ");

        assertEquals("Ana Silva", member.name());
        verify(repository).create(familyId, "Ana Silva", false);
        assertThrows(IllegalArgumentException.class,
                () -> service.create(userId, " "));
    }

    @Test
    void listsOnlyMembersFromCurrentFamily() {
        FamilyMemberRepository repository = mock(FamilyMemberRepository.class);
        FamilyRepository familyRepository = mock(FamilyRepository.class);
        FamilyMemberService service = new FamilyMemberService(repository, familyRepository);
        UUID userId = UUID.randomUUID();
        UUID familyId = UUID.randomUUID();

        when(familyRepository.findByUserId(userId)).thenReturn(Optional.of(
                new Family(familyId, "Family", null)));
        when(repository.findByFamilyId(familyId)).thenReturn(List.of());

        assertEquals(List.of(), service.list(userId));
    }

    @Test
    void updatesResponsibilityOnlyInsideCurrentFamily() {
        FamilyMemberRepository repository = mock(FamilyMemberRepository.class);
        FamilyRepository familyRepository = mock(FamilyRepository.class);
        FamilyMemberService service = new FamilyMemberService(repository, familyRepository);
        UUID userId = UUID.randomUUID();
        UUID familyId = UUID.randomUUID();
        UUID memberId = UUID.randomUUID();

        when(familyRepository.findByUserId(userId)).thenReturn(Optional.of(
                new Family(familyId, "Family", null)));
        when(repository.updateResponsible(memberId, familyId, true)).thenReturn(true);
        when(repository.findByIdAndFamilyId(memberId, familyId)).thenReturn(Optional.of(
                new FamilyMember(memberId, familyId, "Ana Silva", true, false, null, null)));

        FamilyMember member = service.updateResponsible(userId, memberId, true);

        assertEquals(true, member.responsible());
        verify(repository).updateResponsible(memberId, familyId, true);
    }

    @Test
    void rejectsDeletingMemberOutsideCurrentFamily() {
        FamilyMemberRepository repository = mock(FamilyMemberRepository.class);
        FamilyRepository familyRepository = mock(FamilyRepository.class);
        FamilyMemberService service = new FamilyMemberService(repository, familyRepository);
        UUID userId = UUID.randomUUID();
        UUID familyId = UUID.randomUUID();
        UUID memberId = UUID.randomUUID();

        when(familyRepository.findByUserId(userId)).thenReturn(Optional.of(
                new Family(familyId, "Family", null)));
        when(repository.delete(memberId, familyId)).thenReturn(false);

        assertThrows(IllegalArgumentException.class,
                () -> service.delete(userId, memberId));
    }

    @Test
    void editsNameWithoutChangingMemberIdentityOrResponsibility() {
        FamilyMemberRepository repository = mock(FamilyMemberRepository.class);
        FamilyRepository familyRepository = mock(FamilyRepository.class);
        FamilyMemberService service = new FamilyMemberService(repository, familyRepository);
        UUID userId = UUID.randomUUID();
        UUID familyId = UUID.randomUUID();
        UUID memberId = UUID.randomUUID();
        when(familyRepository.findByUserId(userId)).thenReturn(Optional.of(new Family(familyId, "Family", null)));
        when(repository.updateName(memberId, familyId, "AB")).thenReturn(true);
        when(repository.updateName(memberId, familyId, "x".repeat(50))).thenReturn(true);
        when(repository.findByIdAndFamilyId(memberId, familyId)).thenReturn(Optional.of(
                new FamilyMember(memberId, familyId, "AB", true, true, null, null)));
        FamilyMember result = service.updateName(userId, memberId, "  AB  ");
        assertEquals(memberId, result.id());
        assertEquals(familyId, result.familyId());
        assertEquals(true, result.responsible());
        assertEquals(true, result.primary());
        service.updateName(userId, memberId, "x".repeat(50));
        verify(repository).updateName(memberId, familyId, "AB");
        assertThrows(IllegalArgumentException.class, () -> service.updateName(userId, memberId, "x"));
        assertThrows(IllegalArgumentException.class, () -> service.updateName(userId, memberId, "x".repeat(51)));
    }
}
