package com.oraculum.backend.billreminder;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/families/me/bill-reminders")
public class BillReminderController {
    private final BillReminderService bills;

    public BillReminderController(BillReminderService bills) {
        this.bills = bills;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication) {
        return ResponseEntity.ok(bills.list(userId(authentication)));
    }

    @PostMapping
    public ResponseEntity<?> create(Authentication authentication,
                                    @RequestBody(required = false) BillRequest request) {
        UUID user = userId(authentication);
        BillRequest valid = validate(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(bills.create(user, valid.name(), valid.dueDay()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(Authentication authentication, @PathVariable String id,
                                    @RequestBody(required = false) BillRequest request) {
        UUID user = userId(authentication);
        BillRequest valid = validate(request);
        return ResponseEntity.ok(bills.update(user, billId(id), valid.name(), valid.dueDay()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(Authentication authentication, @PathVariable String id) {
        bills.delete(userId(authentication), billId(id));
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<BillReminderDtos.ErrorResponse> malformed() {
        return failed(BillReminderException.invalid());
    }

    @ExceptionHandler(BillReminderException.class)
    public ResponseEntity<BillReminderDtos.ErrorResponse> failed(BillReminderException exception) {
        return ResponseEntity.status(exception.status())
                .body(new BillReminderDtos.ErrorResponse(exception.getMessage(), exception.code()));
    }

    record BillRequest(String name, Integer dueDay) {
    }

    private static BillRequest validate(BillRequest request) {
        if (request == null || request.name() == null || request.dueDay() == null) {
            throw BillReminderException.invalid();
        }
        String name = request.name().trim();
        int day = request.dueDay();
        if (name.isEmpty() || name.length() > 100 || day < 1 || day > 31) {
            throw BillReminderException.invalid();
        }
        return new BillRequest(name, day);
    }

    private static UUID billId(String id) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException exception) {
            throw BillReminderException.notFound();
        }
    }

    private static UUID userId(Authentication authentication) {
        try {
            return UUID.fromString(authentication.getPrincipal().toString());
        } catch (RuntimeException exception) {
            throw new BillReminderException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "auth.unauthenticated");
        }
    }
}
