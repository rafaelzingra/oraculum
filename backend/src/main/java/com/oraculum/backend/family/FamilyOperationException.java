package com.oraculum.backend.family;

public class FamilyOperationException extends IllegalArgumentException {
    private final boolean conflict;

    public FamilyOperationException(String message, boolean conflict) {
        super(message);
        this.conflict = conflict;
    }

    public boolean conflict() {
        return conflict;
    }
}
