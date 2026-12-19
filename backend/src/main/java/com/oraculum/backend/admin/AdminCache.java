package com.oraculum.backend.admin;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

import org.springframework.stereotype.Component;

/** Feature 052: cache em memória por bloco (10 minutos). Só guarda sucesso; falha tenta de novo na próxima. */
@Component
public class AdminCache {
    static final Duration TTL = Duration.ofMinutes(10);

    private record Entry(Object value, Instant storedAt) {
    }

    private final Map<String, Entry> entries = new ConcurrentHashMap<>();
    private final Clock clock;

    public AdminCache() {
        this(Clock.systemUTC());
    }

    AdminCache(Clock clock) {
        this.clock = clock;
    }

    @SuppressWarnings("unchecked")
    public <T> T get(String key, Supplier<T> loader) {
        Entry entry = entries.get(key);
        Instant now = clock.instant();
        if (entry != null && Duration.between(entry.storedAt(), now).compareTo(TTL) < 0) {
            return (T) entry.value();
        }
        T value = loader.get();
        entries.put(key, new Entry(value, now));
        return value;
    }
}
