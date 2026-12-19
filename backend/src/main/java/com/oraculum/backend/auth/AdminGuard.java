package com.oraculum.backend.auth;

import java.util.UUID;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/** Feature 052: diz se a sessão atual é de um admin. Quem chama devolve 404 quando não for. */
@Component
public class AdminGuard {
    private final AdminEmails adminEmails;
    private final UserRepository userRepository;

    public AdminGuard(AdminEmails adminEmails, UserRepository userRepository) {
        this.adminEmails = adminEmails;
        this.userRepository = userRepository;
    }

    public boolean isAdmin(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) {
            return false;
        }
        try {
            UUID userId = UUID.fromString(authentication.getPrincipal().toString());
            return userRepository.findById(userId).map(user -> adminEmails.isAdmin(user.email())).orElse(false);
        } catch (RuntimeException exception) {
            return false;
        }
    }
}
