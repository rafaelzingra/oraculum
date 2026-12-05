package com.oraculum.backend.family;

import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families")
public class FamilyController {
    private final FamilyService familyService;

    public FamilyController(FamilyService familyService) {
        this.familyService = familyService;
    }

    @PostMapping
    public ResponseEntity<?> create(Authentication authentication,
                                    @RequestBody FamilyDtos.CreateFamilyRequest request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        try {
            Family family = familyService.create(userId, request == null ? null : request.name());
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new FamilyDtos.FamilyResponse(family.id().toString(), family.name()));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest()
                    .body(new FamilyDtos.ErrorResponse("Nome de família inválido."));
        } catch (IllegalStateException exception) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new FamilyDtos.ErrorResponse("Usuário já possui uma família."));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication authentication) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        Optional<Family> family = familyService.findByUserId(userId);
        if (family.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FamilyDtos.ErrorResponse("Família não encontrada."));
        }

        Family current = family.get();
        return ResponseEntity.ok(new FamilyDtos.FamilyResponse(current.id().toString(), current.name()));
    }

    private UUID authenticatedUserId(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) {
            return null;
        }
        try {
            return UUID.fromString(authentication.getPrincipal().toString());
        } catch (RuntimeException exception) {
            return null;
        }
    }
}
