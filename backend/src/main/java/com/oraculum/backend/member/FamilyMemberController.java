package com.oraculum.backend.member;

import java.util.UUID;

import com.oraculum.backend.family.FamilyOperationException;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/members")
public class FamilyMemberController {
    private final FamilyMemberService memberService;

    public FamilyMemberController(FamilyMemberService memberService) {
        this.memberService = memberService;
    }

    @PostMapping
    public ResponseEntity<?> create(Authentication authentication,
                                    @RequestBody FamilyMemberDtos.CreateMemberRequest request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        try {
            FamilyMember member = memberService.create(userId, request == null ? null : request.name());
            return ResponseEntity.status(HttpStatus.CREATED).body(response(member));
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                    .body(new FamilyMemberDtos.ErrorResponse(exception.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        try {
            var members = memberService.list(userId).stream().map(this::response).toList();
            return ResponseEntity.ok(members);
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new FamilyMemberDtos.ErrorResponse(exception.getMessage()));
        }
    }

    @PatchMapping("/{memberId}")
    public ResponseEntity<?> updateResponsible(Authentication authentication,
                                               @PathVariable UUID memberId,
                                               @RequestBody FamilyMemberDtos.UpdateResponsibleRequest request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        try {
            Boolean responsible = request == null ? null : request.responsible();
            FamilyMember member = memberService.updateResponsible(userId, memberId, responsible);
            return ResponseEntity.ok(response(member));
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                    .body(new FamilyMemberDtos.ErrorResponse(exception.getMessage()));
        }
    }

    @DeleteMapping("/{memberId}")
    public ResponseEntity<?> delete(Authentication authentication, @PathVariable UUID memberId) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        try {
            memberService.delete(userId, memberId);
            return ResponseEntity.noContent().build();
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                    .body(new FamilyMemberDtos.ErrorResponse(exception.getMessage()));
        }
    }

    @PatchMapping("/{memberId}/name")
    public ResponseEntity<?> updateName(Authentication authentication, @PathVariable UUID memberId,
                                        @RequestBody FamilyMemberDtos.UpdateNameRequest request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(response(memberService.updateName(userId, memberId,
                    request == null ? null : request.name())));
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                    .body(new FamilyMemberDtos.ErrorResponse(exception.getMessage()));
        }
    }

    @PatchMapping("/{memberId}/birth-date")
    public ResponseEntity<?> updateBirthDate(Authentication authentication, @PathVariable UUID memberId,
                                             @RequestBody(required = false) JsonNode request) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            if (request == null || !request.has("birthDate")
                    || !(request.get("birthDate").isNull() || request.get("birthDate").isTextual())) {
                throw new InvalidBirthDateException();
            }
            JsonNode value = request.get("birthDate");
            return ResponseEntity.ok(response(memberService.updateBirthDate(userId, memberId,
                    value.isNull() ? null : value.asText())));
        } catch (InvalidBirthDateException exception) {
            return ResponseEntity.badRequest()
                    .body(new FamilyMemberDtos.ErrorResponse(exception.getMessage(), "INVALID_BIRTH_DATE"));
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                    .body(new FamilyMemberDtos.ErrorResponse(exception.getMessage()));
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<FamilyMemberDtos.ErrorResponse> malformed(HttpServletRequest request) {
        if (request.getRequestURI().endsWith("/birth-date")) {
            return ResponseEntity.badRequest().body(new FamilyMemberDtos.ErrorResponse(
                    "Data de nascimento inválida.", "INVALID_BIRTH_DATE"));
        }
        return ResponseEntity.badRequest().body(new FamilyMemberDtos.ErrorResponse("Requisição inválida."));
    }

    @PutMapping("/{memberId}/primary")
    public ResponseEntity<?> selectPrimary(Authentication authentication, @PathVariable UUID memberId) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(memberService.selectPrimary(userId, memberId).stream().map(this::response).toList());
        } catch (FamilyOperationException exception) {
            return ResponseEntity.status(exception.conflict() ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST)
                    .body(new FamilyMemberDtos.ErrorResponse(exception.getMessage()));
        }
    }

    private UUID authenticatedUserId(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) return null;
        try {
            return UUID.fromString(authentication.getPrincipal().toString());
        } catch (RuntimeException exception) {
            return null;
        }
    }

    private FamilyMemberDtos.FamilyMemberResponse response(FamilyMember member) {
        return new FamilyMemberDtos.FamilyMemberResponse(
                member.id().toString(), member.name(), member.responsible(), member.primary(),
                member.birthDate() == null ? null : member.birthDate().toString());
    }
}
