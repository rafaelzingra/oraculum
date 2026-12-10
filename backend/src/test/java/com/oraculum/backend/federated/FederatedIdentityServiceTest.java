package com.oraculum.backend.federated;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.auth.AuthValidator;
import com.oraculum.backend.auth.User;
import com.oraculum.backend.auth.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Tag;

@Tag("unit")
class FederatedIdentityServiceTest {

    @Test
    void resolvesExistingFederatedIdentity() {
        FederatedIdentityRepository federatedRepository = mock(FederatedIdentityRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        FederatedIdentityService service = new FederatedIdentityService(federatedRepository, userRepository, new AuthValidator());
        UUID accountId = UUID.randomUUID();

        when(federatedRepository.findAccountId("google", "subject-1"))
                .thenReturn(Optional.of(accountId));

        assertEquals(accountId, service.resolve("google", "subject-1", "user@example.com", true));
    }

    @Test
    void associatesConfirmedEmailWithExistingAccount() {
        FederatedIdentityRepository federatedRepository = mock(FederatedIdentityRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        FederatedIdentityService service = new FederatedIdentityService(federatedRepository, userRepository, new AuthValidator());
        UUID accountId = UUID.randomUUID();

        when(federatedRepository.findAccountId("google", "subject-1"))
                .thenReturn(Optional.empty());
        User user = new User(accountId, "user@example.com", null, null);
        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));

        assertEquals(accountId, service.resolve("google", "subject-1", "user@example.com", true));
        verify(federatedRepository).link("google", "subject-1", accountId);
    }

    @Test
    void rejectsUnconfirmedEmailAssociation() {
        FederatedIdentityRepository federatedRepository = mock(FederatedIdentityRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        FederatedIdentityService service = new FederatedIdentityService(federatedRepository, userRepository, new AuthValidator());

        assertThrows(IllegalArgumentException.class,
                () -> service.resolve("google", "subject-1", "user@example.com", false));
    }
}
