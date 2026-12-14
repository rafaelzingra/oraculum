package com.oraculum.backend.billreminder;

import org.springframework.http.HttpStatus;

/** Erro de negócio das contas a pagar com o status HTTP e o código do contrato. */
public class BillReminderException extends RuntimeException {
    private final HttpStatus status;
    private final String code;

    public BillReminderException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus status() {
        return status;
    }

    public String code() {
        return code;
    }

    public static BillReminderException invalid() {
        return new BillReminderException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "Dados da conta inválidos.");
    }

    public static BillReminderException limitReached() {
        return new BillReminderException(HttpStatus.CONFLICT, "BILL_LIMIT_REACHED",
                "Limite de 100 contas atingido.");
    }

    public static BillReminderException notFound() {
        return new BillReminderException(HttpStatus.NOT_FOUND, "BILL_NOT_FOUND", "Conta não encontrada.");
    }

    public static BillReminderException noFamily() {
        return new BillReminderException(HttpStatus.CONFLICT, "FAMILY_NOT_FOUND", "Família não encontrada.");
    }
}
