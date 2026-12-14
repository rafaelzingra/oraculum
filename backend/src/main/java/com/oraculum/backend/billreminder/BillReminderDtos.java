package com.oraculum.backend.billreminder;

public final class BillReminderDtos {
    private BillReminderDtos() {
    }

    public record BillResponse(String id, String name, int dueDay) {
    }

    public record ErrorResponse(String error, String code) {
    }
}
