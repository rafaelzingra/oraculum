package com.oraculum.backend.member;

import com.oraculum.backend.family.FamilyOperationException;

/** Data de nascimento rejeitada (formato, anterior a 1900 ou futura). */
public class InvalidBirthDateException extends FamilyOperationException {
    public InvalidBirthDateException() {
        super("Data de nascimento inválida.", false);
    }
}
