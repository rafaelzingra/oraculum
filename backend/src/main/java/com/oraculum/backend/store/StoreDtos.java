package com.oraculum.backend.store;

import com.oraculum.backend.i18n.Messages;

public final class StoreDtos {
    private StoreDtos() {
    }

    public record StoreResponse(String id, String name) {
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
