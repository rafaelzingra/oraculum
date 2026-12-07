package com.oraculum.backend.member;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

import com.oraculum.backend.family.FamilyOperationException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

@SpringBootTest
@Tag("integration")
class FamilyPrimaryConcurrencyIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private FamilyMemberService service;
    @Autowired private TransactionTemplate transactions;
    private UUID userId;
    private UUID familyId;
    private UUID first;
    private UUID second;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        familyId = UUID.randomUUID();
        first = UUID.randomUUID();
        second = UUID.randomUUID();
        jdbc.update("INSERT INTO app_user (id, email) VALUES (?, ?)", userId, userId + "@example.test");
        jdbc.update("INSERT INTO family (id, name) VALUES (?, ?)", familyId, "Family");
        jdbc.update("INSERT INTO user_family (user_id, family_id) VALUES (?, ?)", userId, familyId);
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM family_member WHERE family_id = ?", familyId);
        jdbc.update("DELETE FROM user_family WHERE user_id = ?", userId);
        jdbc.update("DELETE FROM family WHERE id = ?", familyId);
        jdbc.update("DELETE FROM app_user WHERE id = ?", userId);
    }

    @Test
    void serializesSelectionsDemotionsAndRemovalsInBothOrders() throws Exception {
        for (String other : new String[] {"select", "demote", "remove"}) {
            for (boolean selectionFirst : new boolean[] {true, false}) {
                jdbc.update("DELETE FROM family_member WHERE family_id = ?", familyId);
                jdbc.update("INSERT INTO family_member (id, family_id, name, responsible) VALUES "
                        + "(?, ?, 'First', TRUE), (?, ?, 'Second', TRUE)", first, familyId, second, familyId);
                CountDownLatch firstFinished = new CountDownLatch(1);
                CountDownLatch release = new CountDownLatch(1);
                CountDownLatch secondStarted = new CountDownLatch(1);
                try (var executor = Executors.newFixedThreadPool(2)) {
                    var firstFuture = executor.submit(() -> transactions.execute(status -> {
                        perform(selectionFirst ? "select-first" : other);
                        firstFinished.countDown();
                        try {
                            if (!release.await(10, TimeUnit.SECONDS)) throw new IllegalStateException("Timed out");
                        } catch (InterruptedException exception) {
                            Thread.currentThread().interrupt();
                            throw new IllegalStateException(exception);
                        }
                        return null;
                    }));
                    try {
                        assertTrue(firstFinished.await(10, TimeUnit.SECONDS));
                        var secondFuture = executor.submit(() -> {
                            secondStarted.countDown();
                            try {
                                perform(selectionFirst ? other : "select-first");
                            } catch (FamilyOperationException expected) {
                                if (selectionFirst || other.equals("select")) throw expected;
                            }
                        });
                        assertTrue(secondStarted.await(10, TimeUnit.SECONDS));
                        assertThrows(TimeoutException.class, () -> secondFuture.get(250, TimeUnit.MILLISECONDS));
                        release.countDown();
                        firstFuture.get(10, TimeUnit.SECONDS);
                        secondFuture.get(10, TimeUnit.SECONDS);
                    } finally {
                        release.countDown();
                    }
                }
                assertTrue(jdbc.queryForObject("SELECT count(*) FROM family_member WHERE family_id = ? "
                        + "AND primary_responsible", Integer.class, familyId) <= 1);
                assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM family_member WHERE family_id = ? "
                        + "AND primary_responsible AND NOT responsible", Integer.class, familyId));
                assertEquals(true, jdbc.queryForObject("SELECT responsible FROM family_member WHERE id = ?",
                        Boolean.class, second));
            }
        }
    }

    private void perform(String operation) {
        switch (operation) {
            case "select-first" -> service.selectPrimary(userId, first);
            case "select" -> service.selectPrimary(userId, second);
            case "demote" -> service.updateResponsible(userId, first, false);
            case "remove" -> service.delete(userId, first);
            default -> throw new IllegalArgumentException(operation);
        }
    }
}
