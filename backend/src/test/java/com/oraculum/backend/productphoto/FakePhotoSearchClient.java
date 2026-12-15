package com.oraculum.backend.productphoto;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Function;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

/** Pexels simulado dos testes da Feature 041: registra as buscas e responde como o teste mandar. */
public class FakePhotoSearchClient implements PhotoSearchClient {
    final List<String> queries = new CopyOnWriteArrayList<>();
    volatile Function<String, List<Photo>> handler = FakePhotoSearchClient::defaultPhotos;

    static List<Photo> defaultPhotos(String query) {
        return photos(1);
    }

    static List<Photo> photos(int count) {
        List<Photo> result = new ArrayList<>();
        for (int i = 1; i <= count; i++) {
            result.add(new Photo(String.valueOf(i), "https://images.pexels.com/photos/" + i + "/p.jpeg?w=130",
                    "Photographer " + i, "https://www.pexels.com/@photographer-" + i,
                    "https://www.pexels.com/photo/" + i + "/"));
        }
        return result;
    }

    void reset() {
        queries.clear();
        handler = FakePhotoSearchClient::defaultPhotos;
    }

    @Override
    public List<Photo> search(String query) {
        queries.add(query);
        return handler.apply(query);
    }

    @TestConfiguration
    public static class Config {
        @Bean
        @Primary
        FakePhotoSearchClient fakePhotoSearchClient() {
            return new FakePhotoSearchClient();
        }
    }
}
