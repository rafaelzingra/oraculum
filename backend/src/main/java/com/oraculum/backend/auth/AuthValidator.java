package com.oraculum.backend.auth;

import java.util.regex.Pattern;

import org.springframework.stereotype.Component;

@Component
public class AuthValidator {
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    public String normalizeEmail(String email) {
        if (email == null) return "";
        return email.trim().toLowerCase(java.util.Locale.ROOT);
    }

    public boolean isValidEmail(String email) {
        String normalized = normalizeEmail(email);
        return !normalized.isBlank() && EMAIL_PATTERN.matcher(normalized).matches();
    }

    public boolean isValidPassword(String password) {
        if (password == null || password.length() < 8) return false;
        boolean upper = password.chars().anyMatch(Character::isUpperCase);
        boolean digit = password.chars().anyMatch(Character::isDigit);
        boolean symbol = password.chars().anyMatch(ch -> !Character.isLetterOrDigit(ch));
        return upper && digit && symbol;
    }
}
