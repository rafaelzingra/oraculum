package com.oraculum.backend.billreminder;

import com.oraculum.backend.i18n.Messages;

public final class BillReminderDtos {
    private BillReminderDtos() {
    }

    public record BillResponse(String id, String name, int dueDay) {
    }

    public record ErrorResponse(String error, String code) {
        public ErrorResponse {
            error = Messages.text(error);
        }

    }
}
