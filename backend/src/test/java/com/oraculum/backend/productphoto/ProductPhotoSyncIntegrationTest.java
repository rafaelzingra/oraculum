package com.oraculum.backend.productphoto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

/** Feature 041, T002 e T003: criação sem rede, lote com reserva, cota por hora e estados finais. */
class ProductPhotoSyncIntegrationTest extends ProductPhotoIntegrationSupport {
    @Test
    void creatingProductsCreatesPendingRowAndNeverCallsPexels() throws Exception {
        UUID product = product(user, "Rice");

        assertEquals("PENDING", photoStatus(product));
        assertEquals(0, fake.queries.size());
        assertEquals(0, attempts());
    }

    @Test
    void syncFindsFirstResultAndMarksEmptyAsNotFoundAndNeverSearchesAgain() throws Exception {
        UUID rice = product(user, "Rice");
        UUID unknown = product(user, "Zzzz");
        fake.handler = query -> query.equals("Zzzz") ? List.of() : FakePhotoSearchClient.photos(3);

        var result = service(150).sync(user);

        assertEquals(2, result.processed());
        assertEquals(0, result.pending());
        assertEquals("FOUND", photoStatus(rice));
        assertEquals("https://images.pexels.com/photos/1/p.jpeg?w=130",
                jdbc.queryForObject("SELECT photo_url FROM product_photo WHERE product_id = ?", String.class, rice));
        assertEquals("NOT_FOUND", photoStatus(unknown));

        var again = service(150).sync(user);
        assertEquals(0, again.processed());
        assertEquals(2, fake.queries.size());
    }

    @Test
    void batchesOfFiveAndHourlyLimitAreRespectedAcrossBatchesAndOptions() throws Exception {
        for (int i = 0; i < 12; i++) product(user, "Item " + (10 + i));
        ProductPhotoService service = service(8);

        var first = service.sync(user);
        assertEquals(5, first.processed());
        assertEquals(7, first.pending());
        UUID any = jdbc.queryForObject("SELECT product_id FROM product_photo WHERE status = 'FOUND' LIMIT 1", UUID.class);
        assertEquals(1, service.options(user, any).size());
        assertEquals(6, attempts());

        var second = service.sync(user);
        assertEquals(2, second.processed());
        assertEquals(5, second.pending());
        assertEquals(8, attempts());
        assertThrows(ProductPhotoService.Unavailable.class, () -> service.options(user, any));
        assertEquals(0, service.sync(user).processed());
        assertEquals(8, attempts());
        assertEquals(8, fake.queries.size());
        assertEquals(5, jdbc.queryForObject("SELECT COUNT(*) FROM product_photo WHERE status = 'PENDING'"
                + " AND claimed_until IS NULL", Integer.class));

        clock.advance(Duration.ofMinutes(61));
        assertEquals(5, service.sync(user).processed());
    }

    @Test
    void failedSearchKeepsPendingCountsAttemptAndWaitsFiveMinutes() throws Exception {
        UUID rice = product(user, "Rice");
        fake.handler = query -> {
            throw new PhotoSearchClient.Unavailable("down");
        };
        ProductPhotoService service = service(150);

        var failed = service.sync(user);

        assertEquals(0, failed.processed());
        assertEquals(1, failed.pending());
        assertEquals("PENDING", photoStatus(rice));
        assertEquals(1, attempts());
        assertNotNull(jdbc.queryForObject("SELECT claimed_until FROM product_photo WHERE product_id = ?",
                java.sql.Timestamp.class, rice));

        clock.advance(Duration.ofMinutes(4));
        assertEquals(0, service.sync(user).processed());
        assertEquals(1, fake.queries.size());

        fake.reset();
        clock.advance(Duration.ofMinutes(2));
        assertEquals(1, service.sync(user).processed());
        assertEquals("FOUND", photoStatus(rice));
        assertEquals(2, attempts());
    }

    @Test
    void userChoiceAndRemovalAreNeverOverwrittenNorSearchedAgain() throws Exception {
        UUID chosen = product(user, "Rice");
        UUID removed = product(user, "Beans");
        ProductPhotoService service = service(150);
        service.choose(user, chosen, new ProductPhotoService.Choice("https://images.pexels.com/photos/9/x.jpeg",
                "Me", "https://www.pexels.com/@me", "https://www.pexels.com/photo/9/"));
        service.remove(user, removed);

        var result = service.sync(user);

        assertEquals(0, result.processed());
        assertEquals(0, result.pending());
        assertEquals(0, fake.queries.size());
        assertEquals("FOUND", photoStatus(chosen));
        assertEquals("https://images.pexels.com/photos/9/x.jpeg",
                jdbc.queryForObject("SELECT photo_url FROM product_photo WHERE product_id = ?", String.class, chosen));
        assertEquals("REMOVED", photoStatus(removed));
        assertNull(jdbc.queryForObject("SELECT photo_url FROM product_photo WHERE product_id = ?", String.class, removed));
    }

    @Test
    void secondSyncWhileTheFirstIsInFlightDoesNotSearchTheSameProduct() throws Exception {
        product(user, "Rice");
        CountDownLatch entered = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        fake.handler = query -> {
            entered.countDown();
            try {
                release.await(10, TimeUnit.SECONDS);
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
            }
            return FakePhotoSearchClient.photos(1);
        };
        ProductPhotoService service = service(150);
        ExecutorService executor = Executors.newSingleThreadExecutor();
        try {
            Future<ProductPhotoService.SyncResult> first = executor.submit(() -> service.sync(user));
            assertEquals(true, entered.await(10, TimeUnit.SECONDS));

            var second = service.sync(user);

            assertEquals(0, second.processed());
            assertEquals(1, second.pending());
            assertEquals(1, fake.queries.size());
            release.countDown();
            assertEquals(1, first.get(10, TimeUnit.SECONDS).processed());
        } finally {
            release.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void concurrentCallsNearTheCeilingNeverExceedTheHourlyLimit() throws Exception {
        for (int i = 0; i < 5; i++) {
            product(user, "Mine " + i);
            product(otherUser, "Theirs " + i);
        }
        ProductPhotoService service = service(5);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(3);
        try {
            Future<ProductPhotoService.SyncResult> a = executor.submit(() -> {
                start.await();
                return service.sync(user);
            });
            Future<ProductPhotoService.SyncResult> b = executor.submit(() -> {
                start.await();
                return service.sync(otherUser);
            });
            UUID any = UUID.fromString(jdbc.queryForObject("SELECT id FROM product WHERE family_id = ? LIMIT 1", String.class, family));
            Future<Boolean> c = executor.submit(() -> {
                start.await();
                try {
                    service.options(user, any);
                    return true;
                } catch (ProductPhotoService.Unavailable exception) {
                    return false;
                }
            });
            start.countDown();
            int processed = a.get(20, TimeUnit.SECONDS).processed() + b.get(20, TimeUnit.SECONDS).processed();
            boolean optionsReserved = c.get(20, TimeUnit.SECONDS);

            assertEquals(5, attempts());
            assertEquals(5, fake.queries.size());
            assertEquals(processed + (optionsReserved ? 1 : 0), 5);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void syncOnlyTouchesTheCallersFamily() throws Exception {
        UUID mine = product(user, "Rice");
        UUID theirs = product(otherUser, "Beans");

        assertEquals(1, service(150).sync(user).processed());

        assertEquals("FOUND", photoStatus(mine));
        assertEquals("PENDING", photoStatus(theirs));
    }

    @Test
    void syncRouteRequiresSessionAndOnlyAcceptsPost() throws Exception {
        mockMvc.perform(post("/families/me/product-photos/sync")).andExpect(status().isUnauthorized());
        mockMvc.perform(as(user, get("/families/me/product-photos/sync"))).andExpect(status().isForbidden());
    }

    @Test
    void syncRouteReturnsCountsAndNeverFailsWhenPexelsIsDown() throws Exception {
        product(user, "Rice");
        fake.handler = query -> {
            throw new PhotoSearchClient.Unavailable("down");
        };
        mockMvc.perform(as(user, post("/families/me/product-photos/sync")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.processed").value(0))
                .andExpect(jsonPath("$.pending").value(1));
    }
}
