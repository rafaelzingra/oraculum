package com.oraculum.backend.family;

public final class FamilyDtos {
    private FamilyDtos() {
    }

    public record CreateFamilyRequest(String name) {
    }

    public record FamilyResponse(String id, String name) {
    }

    public record ErrorResponse(String error) {
    }
}
