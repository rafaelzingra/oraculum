package com.oraculum.backend.auth;

import java.time.Duration;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {
    private final AuthService authService;
    private final AdminGuard adminGuard;
    private final JwtService jwtService;
    private final RevokedSessionRepository revokedSessions;

    public AuthController(AuthService authService, AdminGuard adminGuard, JwtService jwtService, RevokedSessionRepository revokedSessions) {
        this.adminGuard = adminGuard;
        this.authService = authService;
        this.jwtService = jwtService;
        this.revokedSessions = revokedSessions;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody AuthDtos.AuthRequest request) {
        try {
            User user = authService.register(request.email(), request.password());
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new AuthDtos.AuthResponse(user.id().toString(), user.email(), user.language()));
        } catch (AccessNotAllowedException exception) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new AuthDtos.ErrorResponse("auth.access_not_allowed"));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest()
                    .body(new AuthDtos.ErrorResponse("auth.invalid_registration"));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthDtos.AuthRequest request) {
        try {
            String token = authService.login(request.email(), request.password());
            ResponseCookie cookie = ResponseCookie.from("jwt", token)
                    .httpOnly(true)
                    .path("/")
                    .sameSite("Strict")
                    .maxAge(Duration.ofHours(4))
                    .build();
            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, cookie.toString())
                    .build();
        } catch (TooManyLoginAttemptsException exception) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new AuthDtos.ErrorResponse("auth.too_many_attempts"));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new AuthDtos.ErrorResponse("auth.invalid_credentials"));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@CookieValue(name = "jwt", required = false) String token) {
        JwtService.SessionToken session = null;
        if (token != null) {
            try {
                session = jwtService.parseSession(token);
            } catch (RuntimeException ignored) {
                // cookie inválido, expirado ou de outra finalidade: nada a encerrar
            }
        }
        if (session != null) {
            try {
                revokedSessions.revoke(session.jti(), session.expiresAt());
            } catch (RuntimeException exception) {
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
            }
        }
        ResponseCookie cookie = ResponseCookie.from("jwt", "")
                .httpOnly(true)
                .path("/")
                .sameSite("Strict")
                .maxAge(Duration.ZERO)
                .build();
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .build();
    }

    @PutMapping("/me/language")
    public ResponseEntity<?> updateLanguage(Authentication authentication,
                                            @RequestBody(required = false) AuthDtos.LanguageRequest request) {
        if (authentication == null || authentication.getPrincipal() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        String language = request == null ? null : request.language();
        if (!"pt".equals(language) && !"en".equals(language)) {
            return ResponseEntity.badRequest().body(new AuthDtos.ErrorResponse("auth.invalid_language"));
        }
        try {
            java.util.UUID userId = java.util.UUID.fromString(authentication.getPrincipal().toString());
            authService.updateLanguage(userId, language);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            java.util.UUID userId = java.util.UUID.fromString(authentication.getPrincipal().toString());
            User user = authService.findById(userId);
            return ResponseEntity.ok(new AuthDtos.AuthResponse(user.id().toString(), user.email(), user.language(),
                    adminGuard.isAdmin(authentication)));
        } catch (RuntimeException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }
}
