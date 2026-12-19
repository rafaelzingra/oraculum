package com.oraculum.backend.auth;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthValidator validator;
    private final LoginAttemptService loginAttempts;
    private final AllowedEmails allowedEmails;
    private final LoginEvents loginEvents;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, AuthValidator validator, LoginAttemptService loginAttempts,
                       AllowedEmails allowedEmails) {
        this(userRepository, passwordEncoder, jwtService, validator, loginAttempts, allowedEmails, null);
    }

    @Autowired
    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, AuthValidator validator, LoginAttemptService loginAttempts,
                       AllowedEmails allowedEmails, LoginEvents loginEvents) {
        this.loginEvents = loginEvents;
        this.allowedEmails = allowedEmails;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.validator = validator;
        this.loginAttempts = loginAttempts;
    }

    public User register(String email, String password) {
        String normalizedEmail = validator.normalizeEmail(email);
        if (!validator.isValidEmail(normalizedEmail) || !validator.isValidPassword(password)) {
            throw new IllegalArgumentException("auth.invalid_registration");
        }
        if (!allowedEmails.isAllowed(normalizedEmail)) {
            throw new AccessNotAllowedException();
        }
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException("auth.invalid_registration");
        }

        UUID id = UUID.randomUUID();
        String hash = passwordEncoder.encode(password);
        try {
            userRepository.create(id, normalizedEmail, hash);
        } catch (DataIntegrityViolationException exception) {
            throw new IllegalArgumentException("auth.invalid_registration");
        }
        return userRepository.findById(id).orElseThrow();
    }

    public String login(String email, String password) {
        String normalizedEmail = validator.normalizeEmail(email);
        if (loginAttempts.isLocked(normalizedEmail)) {
            throw new TooManyLoginAttemptsException();
        }
        var user = userRepository.findByEmail(normalizedEmail);
        if (user.isEmpty() || user.get().passwordHash() == null
                || !passwordEncoder.matches(password, user.get().passwordHash())) {
            loginAttempts.recordFailure(normalizedEmail);
            throw new IllegalArgumentException("auth.invalid_credentials");
        }
        loginAttempts.clear(normalizedEmail);
        if (!allowedEmails.isAllowed(user.get().email())) {
            // Mesma resposta de credencial errada: não revela quem está na lista.
            throw new IllegalArgumentException("auth.invalid_credentials");
        }
        if (loginEvents != null) {
            loginEvents.record(user.get().id());
        }
        return jwtService.generateToken(user.get().id());
    }

    public void updateLanguage(UUID id, String language) {
        if (!userRepository.updateLanguage(id, language)) {
            throw new IllegalArgumentException("auth.unauthenticated");
        }
    }

    public User findById(UUID id) {
        return userRepository.findById(id).orElseThrow();
    }
}
