package com.oraculum.backend.family;

import org.springframework.http.HttpStatus;

/** Recusa do convite com o código do contrato (Solutions, Contrato da API). */
public class InvitationException extends RuntimeException {
    private final String code;
    private final HttpStatus status;

    public InvitationException(String message, String code, HttpStatus status) {
        super(message);
        this.code = code;
        this.status = status;
    }

    public String code() {
        return code;
    }

    public HttpStatus status() {
        return status;
    }

    static InvitationException familyNotFound() {
        return new InvitationException("Família não encontrada.", "FAMILY_NOT_FOUND", HttpStatus.CONFLICT);
    }

    static InvitationException familyFull() {
        return new InvitationException("A família já tem o número máximo de usuários.", "FAMILY_FULL", HttpStatus.CONFLICT);
    }

    static InvitationException invalid() {
        return new InvitationException("Convite inválido.", "INVITATION_INVALID", HttpStatus.NOT_FOUND);
    }

    static InvitationException alreadyInFamily() {
        return new InvitationException("Usuário já pertence a uma família.", "ALREADY_IN_FAMILY", HttpStatus.CONFLICT);
    }
}
