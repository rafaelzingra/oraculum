package com.oraculum.backend.family;

import java.util.Optional;
import java.util.UUID;

import com.oraculum.backend.member.FamilyMemberDtos;
import com.oraculum.backend.member.FamilyMemberService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families")
public class FamilyController {
    private final FamilyService familyService;
    private final FamilyMemberService memberService;

    public FamilyController(FamilyService familyService, FamilyMemberService memberService) {
        this.familyService = familyService;
        this.memberService = memberService;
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
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                    .body(new FamilyDtos.ErrorResponse(exception.getMessage()));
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
                    .body(new FamilyDtos.ErrorResponse("Família não encontrada.", "FAMILY_NOT_FOUND"));
        }

        Family current = family.get();
        return ResponseEntity.ok(new FamilyDtos.FamilyResponse(current.id().toString(), current.name()));
    }

    @PatchMapping("/me")
    public ResponseEntity<?> updateName(Authentication authentication,
                                        @RequestBody FamilyDtos.UpdateFamilyRequest request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            Family family = familyService.updateName(userId, request == null ? null : request.name());
            return ResponseEntity.ok(new FamilyDtos.FamilyResponse(family.id().toString(), family.name()));
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                    .body(new FamilyDtos.ErrorResponse(exception.getMessage()));
        }
    }

    @DeleteMapping("/me/primary-responsible")
    public ResponseEntity<?> clearPrimary(Authentication authentication) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(memberService.clearPrimary(userId).stream()
                    .map(member -> new FamilyMemberDtos.FamilyMemberResponse(
                            member.id().toString(), member.name(), member.responsible(), member.primary(),
                            member.birthDate() == null ? null : member.birthDate().toString()))
                    .toList());
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                    .body(new FamilyDtos.ErrorResponse(exception.getMessage()));
        }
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
