package com.oraculum.backend.productphoto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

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
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.util.ReflectionTestUtils;

/** Feature 041, T002 e T003: criação sem rede, lote com reserva, cota por minuto, cache de 24 h e estados finais. */
class ProductPhotoSyncIntegrationTest extends ProductPhotoIntegrationSupport {
    @Autowired
    private ProductPhotoService service;

    @Test
    void perMinuteLimitComesFromTheConfiguredProperty() {
        assertEquals(8, ReflectionTestUtils.getField(service, "perMinuteLimit"));
    }

    @Test
    void creatingProductsCreatesPendingRowAndNeverCallsOpenFoodFacts() throws Exception {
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
        assertTrue(photoUrl(rice).startsWith(localPrefix(rice)), photoUrl(rice));
        assertArrayEquals(FakePhotoSearchClient.IMAGE_BYTES,
                jdbc.queryForObject("SELECT image FROM product_photo WHERE product_id = ?", byte[].class, rice));
        assertEquals(List.of("https://images.openfoodfacts.org/photo/1/p_150.jpg"), fake.downloads);
        assertEquals("NOT_FOUND", photoStatus(unknown));

        var again = service(150).sync(user);
        assertEquals(0, again.processed());
        assertEquals(2, fake.queries.size());
    }

    @Test
    void batchesOfFiveAndPerMinuteLimitAreRespectedAcrossBatchesAndOptions() throws Exception {
        for (int i = 0; i < 12; i++) product(user, "Item " + (10 + i));
        ProductPhotoService service = service(8);

        var first = service.sync(user);
        assertEquals(5, first.processed());
        assertEquals(7, first.pending());
        UUID searched = jdbc.queryForObject("SELECT product_id FROM product_photo WHERE status = 'FOUND' LIMIT 1",
                UUID.class);
        UUID pending = jdbc.queryForObject("SELECT product_id FROM product_photo WHERE family_id = ?"
                + " AND status = 'PENDING' ORDER BY created_at DESC, product_id DESC LIMIT 1", UUID.class, family);
        assertEquals(1, service.options(user, searched).size());
        assertEquals(5, attempts());
        assertEquals(1, service.options(user, pending).size());
        assertEquals(6, attempts());

        var second = service.sync(user);
        assertEquals(2, second.processed());
        assertEquals(5, second.pending());
        assertEquals(8, attempts());
        UUID stillPending = jdbc.queryForObject("SELECT product_id FROM product_photo WHERE family_id = ?"
                + " AND status = 'PENDING' AND product_id <> ? LIMIT 1", UUID.class, family, pending);
        assertThrows(ProductPhotoService.Unavailable.class, () -> service.options(user, stillPending));
        assertEquals(1, service.options(user, searched).size());
        assertEquals(8, attempts());
        assertEquals(8, fake.queries.size());

        clock.advance(Duration.ofSeconds(61));
        assertEquals(5, service.sync(user).processed());
    }

    @Test
    void searchesAreCachedForTwentyFourHoursAcrossFamiliesIncludingEmptyResults() throws Exception {
        UUID mine = product(user, "Rice");
        UUID theirs = product(otherUser, " rice ");
        UUID unknown = product(user, "Zzzz");
        fake.handler = query -> query.equals("Zzzz") ? List.of() : FakePhotoSearchClient.photos(3);
        ProductPhotoService service = service(150);

        assertEquals(2, service.sync(user).processed());
        assertEquals(1, service.sync(otherUser).processed());
        assertEquals(3, service.options(user, mine).size());
        assertEquals(0, service.options(user, unknown).size());

        assertEquals(List.of("Rice", "Zzzz"), fake.queries);
        assertEquals(2, attempts());
        assertEquals("FOUND", photoStatus(theirs));

        clock.advance(Duration.ofHours(24).plusSeconds(1));
        assertEquals(3, service.options(user, mine).size());
        assertEquals(3, fake.queries.size());
    }

    @Test
    void eachCategorySearchesItsOpenFactsProjectWithASeparateCache() throws Exception {
        UUID apple = product(user, "Apple", "produce");
        UUID soap = product(user, "Soap", "personal_care");
        UUID food = product(user, "Ração", "pet");
        UUID detergent = product(user, "Detergent", "cleaning");
        UUID theirs = product(otherUser, "Soap", "other");
        ProductPhotoService service = service(150);

        assertEquals(4, service.sync(user).processed());
        assertEquals(1, service.sync(otherUser).processed());

        assertEquals(java.util.Set.of(PhotoSearchClient.Source.values()), java.util.Set.copyOf(fake.sources.subList(0, 4)));
        assertEquals(PhotoSearchClient.Source.FOOD, fake.sources.get(4));
        assertEquals(5, fake.queries.size());
        for (UUID product : List.of(apple, soap, food, detergent, theirs)) assertEquals("FOUND", photoStatus(product));
    }

    @Test
    void failedDownloadKeepsPendingAndRetriesFromTheCacheWithoutANewSearch() throws Exception {
        UUID rice = product(user, "Rice");
        fake.downloader = url -> {
            throw new PhotoSearchClient.Unavailable("down");
        };
        ProductPhotoService service = service(150);

        assertEquals(0, service.sync(user).processed());
        assertEquals("PENDING", photoStatus(rice));

        fake.downloader = url -> new PhotoSearchClient.Image(FakePhotoSearchClient.IMAGE_BYTES, "image/jpeg");
        clock.advance(Duration.ofMinutes(6));
        assertEquals(1, service.sync(user).processed());
        assertEquals("FOUND", photoStatus(rice));
        assertEquals(1, fake.queries.size());
        assertEquals(1, attempts());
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
        service.choose(user, chosen, new ProductPhotoService.Choice("https://images.openfoodfacts.org/photo/9/p_150.jpg",
                "Me", "https://world.openfoodfacts.org/users/me-1/", "https://world.openfoodfacts.org/photos/9/"));
        service.remove(user, removed);

        var result = service.sync(user);

        assertEquals(0, result.processed());
        assertEquals(0, result.pending());
        assertEquals(0, fake.queries.size());
        assertEquals("FOUND", photoStatus(chosen));
        assertTrue(photoUrl(chosen).startsWith(localPrefix(chosen)), photoUrl(chosen));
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
    void concurrentCallsNearTheCeilingNeverExceedThePerMinuteLimit() throws Exception {
        for (int i = 0; i < 5; i++) {
            product(user, "Mine " + i);
            product(otherUser, "Theirs " + i);
        }
        ProductPhotoService service = service(5);
        UUID onlyByOptions = product(user, "Only by options");
        service.remove(user, onlyByOptions);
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
            UUID any = onlyByOptions;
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
    void syncRouteReturnsCountsAndNeverFailsWhenOpenFoodFactsIsDown() throws Exception {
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
