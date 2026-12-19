package com.oraculum.backend.member;

import com.oraculum.backend.i18n.Messages;

public final class FamilyMemberDtos {
    private FamilyMemberDtos() {
    }

    public record CreateMemberRequest(String name, String gender) {
    }

    public record UpdateResponsibleRequest(Boolean responsible) {
    }

    public record UpdateNameRequest(String name) {
    }

    public record FamilyMemberResponse(String id, String name, boolean responsible, boolean primary,
                                       String birthDate, String gender) {
        public static FamilyMemberResponse from(FamilyMember member) {
            return new FamilyMemberResponse(
                    member.id().toString(), member.name(), member.responsible(), member.primary(),
                    member.birthDate() == null ? null : member.birthDate().toString(),
                    member.gender().name());
        }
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
