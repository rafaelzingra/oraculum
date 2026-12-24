package com.oraculum.backend.auth;

/** O e-mail não está na lista de {@link AllowedEmails}. */
public class AccessNotAllowedException extends IllegalArgumentException {
    public AccessNotAllowedException() {
        super("auth.access_not_allowed");
    }
}
