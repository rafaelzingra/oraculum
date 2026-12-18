package com.oraculum.backend.family;

import com.oraculum.backend.i18n.Messages;

public final class FamilyDtos {
    private FamilyDtos() {
    }

    public record CreateFamilyRequest(String name) {
    }

    public record UpdateFamilyRequest(String name) {
    }

    public record FamilyResponse(String id, String name) {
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
