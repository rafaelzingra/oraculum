package com.oraculum.backend.store;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class StoreServiceTest {
    private final FamilyRepository families = mock(FamilyRepository.class);
    private final StoreRepository stores = mock(StoreRepository.class);
    private final StoreService service = new StoreService(stores, families);
    private final UUID user = UUID.randomUUID();
    private final UUID family = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        when(families.findByUserId(user)).thenReturn(Optional.of(new Family(family, "Family", OffsetDateTime.now())));
    }

    @Test
    void removesEverySpecifiedOuterSpaceButPreservesInternalSpaces() {
        String spaces = "\t\n\013\f\r \u0085\u00a0\u1680"
                + "\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a"
                + "\u2028\u2029\u202f\u205f\u3000\ufeff";
        service.create(user, spaces + "Green  Tea" + spaces);
        verify(stores).create(family, "Green  Tea");
    }

    @Test
    void validatesCodePointLimits() {
        service.create(user, "😀😀");
        service.create(user, "😀".repeat(50));
        verify(stores).create(family, "😀😀");
        verify(stores).create(family, "😀".repeat(50));
        for (String invalid : new String[] {null, "", "\u0085\ufeff", "😀", "😀".repeat(51)}) {
            assertThrows(FamilyOperationException.class, () -> service.create(user, invalid));
        }
    }

    @Test
    void requiresFamilyForBothOperations() {
        when(families.findByUserId(user)).thenReturn(Optional.empty());
        assertThrows(FamilyOperationException.class, () -> service.create(user, "Market"));
        assertThrows(FamilyOperationException.class, () -> service.list(user));
        verify(stores, never()).create(any(), anyString());
        verify(stores, never()).findByFamilyId(any());
    }
}
