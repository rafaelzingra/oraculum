package com.oraculum.backend.family;

import java.time.OffsetDateTime;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Convite da família (Solutions, Contrato da API). */
@RestController
@RequestMapping("/families")
public class FamilyInvitationController {
    private final FamilyInvitationService invitations;

    public FamilyInvitationController(FamilyInvitationService invitations) {
        this.invitations = invitations;
    }

    public record InvitationResponse(String token, String expiresAt) {
    }

    public record ActiveInvitation(String expiresAt) {
    }

    public record UserResponse(String email) {
    }

    @PostMapping("/me/invitations")
    public ResponseEntity<?> generate(Authentication authentication, HttpServletRequest request,
                                      @RequestBody(required = false) String body) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!emptyRequest(request, body)) return invalidRequest();
        try {
            FamilyInvitationService.GeneratedInvitation invitation = invitations.generate(userId);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new InvitationResponse(invitation.token(), iso(invitation.expiresAt())));
        } catch (InvitationException exception) {
            return rejected(exception);
        }
    }

    @GetMapping("/me/invitations/active")
    public ResponseEntity<?> active(Authentication authentication, HttpServletRequest request,
                                    @RequestBody(required = false) String body) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!emptyRequest(request, body)) return invalidRequest();
        try {
            ActiveInvitation active = invitations.activeExpiry(userId).map(expiry -> new ActiveInvitation(iso(expiry))).orElse(null);
            return ResponseEntity.ok(Collections.singletonMap("invitation", active));
        } catch (InvitationException exception) {
            return rejected(exception);
        }
    }

    @GetMapping("/me/users")
    public ResponseEntity<?> users(Authentication authentication, HttpServletRequest request,
                                   @RequestBody(required = false) String body) {
        UUID userId = authenticatedUserId(authentication);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!emptyRequest(request, body)) return invalidRequest();
        try {
            List<UserResponse> users = invitations.userEmails(userId).stream().map(UserResponse::new).toList();
            return ResponseEntity.ok(users);
        } catch (InvitationException exception) {
            return rejected(exception);
        }
    }

    static String iso(OffsetDateTime value) {
        return value.toInstant().toString();
    }

    static boolean emptyRequest(HttpServletRequest request, String body) {
        return request.getParameterMap().isEmpty() && (body == null || body.isBlank());
    }

    static ResponseEntity<?> invalidRequest() {
        return ResponseEntity.badRequest().body(new FamilyDtos.ErrorResponse("Requisição inválida.", "INVALID_REQUEST"));
    }

    static ResponseEntity<?> rejected(InvitationException exception) {
        return ResponseEntity.status(exception.status()).body(new FamilyDtos.ErrorResponse(exception.getMessage(), exception.code()));
    }

    static UUID authenticatedUserId(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) return null;
        try {
            return UUID.fromString(authentication.getPrincipal().toString());
        } catch (RuntimeException exception) {
            return null;
        }
    }

}
