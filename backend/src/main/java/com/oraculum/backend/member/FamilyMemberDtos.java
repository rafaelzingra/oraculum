package com.oraculum.backend.member;

import com.oraculum.backend.i18n.Messages;

public final class FamilyMemberDtos {
    private FamilyMemberDtos() {
    }

    public record CreateMemberRequest(String name) {
    }

    public record UpdateResponsibleRequest(Boolean responsible) {
    }

    public record UpdateNameRequest(String name) {
    }

    public record FamilyMemberResponse(String id, String name, boolean responsible, boolean primary,
                                       String birthDate) {
    }

    public record ErrorResponse(String error, String code) {
        public ErrorResponse {
            error = Messages.text(error);
        }

        public ErrorResponse(String error) {
            this(error, "MUTATION_REJECTED");
        }
    }
}
