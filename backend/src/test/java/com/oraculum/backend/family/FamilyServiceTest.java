package com.oraculum.backend.family;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class FamilyServiceTest {
    @Test
    void updatesOnlyTheCurrentFamilyAndValidatesTrimmedName() {
        FamilyRepository repository = mock(FamilyRepository.class);
        FamilyService service = new FamilyService(repository);
        UUID userId = UUID.randomUUID();
        UUID familyId = UUID.randomUUID();
        when(repository.findByUserId(userId)).thenReturn(Optional.of(new Family(familyId, "Old", null)));
        when(repository.updateName(familyId, "AB")).thenReturn(true);
        when(repository.updateName(familyId, "x".repeat(50))).thenReturn(true);

        assertEquals(familyId, service.updateName(userId, "  AB  ").id());
        assertEquals("AB", service.updateName(userId, "  AB  ").name());
        assertEquals("x".repeat(50), service.updateName(userId, "x".repeat(50)).name());
        assertThrows(IllegalArgumentException.class, () -> service.updateName(userId, " x "));
        assertThrows(IllegalArgumentException.class, () -> service.updateName(userId, "x".repeat(51)));
        assertThrows(IllegalArgumentException.class, () -> service.updateName(userId, null));
        verify(repository, org.mockito.Mockito.times(2)).updateName(familyId, "AB");
    }
}
