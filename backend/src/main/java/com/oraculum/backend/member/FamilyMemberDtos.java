package com.oraculum.backend.member;

public final class FamilyMemberDtos {
    private FamilyMemberDtos() {
    }

    public record CreateMemberRequest(String name) {
    }

    public record UpdateResponsibleRequest(Boolean responsible) {
    }

    public record FamilyMemberResponse(String id, String name, boolean responsible) {
    }

    public record ErrorResponse(String error) {
    }
}
