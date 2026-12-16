package com.oraculum.backend.notification;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {
    private final NotificationRepository reads;

    public NotificationService(NotificationRepository reads) {
        this.reads = reads;
    }

    @Transactional(readOnly = true)
    public List<String> keys(UUID userId) {
        return reads.findKeys(userId);
    }

    @Transactional
    public void markRead(UUID userId, List<String> keys) {
        reads.deleteExpired(userId);
        reads.insertAll(userId, keys);
    }
}
