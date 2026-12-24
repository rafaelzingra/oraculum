package com.oraculum.backend.member;

import com.oraculum.backend.family.FamilyOperationException;

/** Gênero rejeitado (fora dos três valores, ausente ou nulo). */
public class InvalidGenderException extends FamilyOperationException {
    public InvalidGenderException() {
        super("member.invalid_gender", false);
    }
}
