package com.oraculum.backend.productphoto;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Function;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

/** Open Food Facts simulado dos testes da Feature 041: registra as buscas e responde como o teste mandar. */
public class FakePhotoSearchClient implements PhotoSearchClient {
    final List<String> queries = new CopyOnWriteArrayList<>();
    final List<Source> sources = new CopyOnWriteArrayList<>();
    static final byte[] IMAGE_BYTES = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3};
    final List<String> downloads = new CopyOnWriteArrayList<>();
    volatile Function<String, List<Photo>> handler = FakePhotoSearchClient::defaultPhotos;
    volatile Function<String, Image> downloader = url -> new Image(IMAGE_BYTES, "image/jpeg");

    static List<Photo> defaultPhotos(String query) {
        return photos(1);
    }

    static List<Photo> photos(int count) {
        List<Photo> result = new ArrayList<>();
        for (int i = 1; i <= count; i++) {
            result.add(new Photo(String.valueOf(i), "https://images.openfoodfacts.org/photo/" + i + "/p_150.jpg",
                    "Photographer " + i, "https://world.openfoodfacts.org/users/photographer-" + i + "/",
                    "https://world.openfoodfacts.org/photos/" + i + "/"));
        }
        return result;
    }

    void reset() {
        queries.clear();
        sources.clear();
        downloads.clear();
        handler = FakePhotoSearchClient::defaultPhotos;
        downloader = url -> new Image(IMAGE_BYTES, "image/jpeg");
    }

    @Override
    public List<Photo> search(String query, Source source) {
        queries.add(query);
        sources.add(source);
        return handler.apply(query);
    }

    @Override
    public Image download(String url) {
        downloads.add(url);
        return downloader.apply(url);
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
