package com.oraculum.backend.auth;

/** Feature 024: o e-mail passou do limite de falhas; o login responde 429 sem verificar a senha. */
public class TooManyLoginAttemptsException extends RuntimeException {
    public TooManyLoginAttemptsException() {
        super("auth.too_many_attempts");
    }
}
