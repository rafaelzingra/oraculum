package com.oraculum.backend.billreminder;

import java.util.List;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BillReminderService {
    static final int LIMIT = 100;

    private final FamilyRepository families;
    private final BillReminderRepository bills;

    public BillReminderService(FamilyRepository families, BillReminderRepository bills) {
        this.families = families;
        this.bills = bills;
    }

    public List<BillReminderDtos.BillResponse> list(UUID userId) {
        return bills.list(requireFamily(userId).id());
    }

    /** Trava a família antes de contar, serializando criações concorrentes e garantindo o limite. */
    @Transactional
    public BillReminderDtos.BillResponse create(UUID userId, String name, int dueDay) {
        UUID familyId = requireFamily(userId).id();
        families.lockFamily(familyId);
        if (bills.count(familyId) >= LIMIT) {
            throw BillReminderException.limitReached();
        }
        UUID id = UUID.randomUUID();
        bills.insert(id, familyId, name, dueDay);
        return new BillReminderDtos.BillResponse(id.toString(), name, dueDay);
    }

    public BillReminderDtos.BillResponse update(UUID userId, UUID id, String name, int dueDay) {
        if (!bills.update(id, requireFamily(userId).id(), name, dueDay)) {
            throw BillReminderException.notFound();
        }
        return new BillReminderDtos.BillResponse(id.toString(), name, dueDay);
    }

    public void delete(UUID userId, UUID id) {
        if (!bills.delete(id, requireFamily(userId).id())) {
            throw BillReminderException.notFound();
        }
    }

    private Family requireFamily(UUID userId) {
        return families.findByUserId(userId).orElseThrow(BillReminderException::noFamily);
    }
}
