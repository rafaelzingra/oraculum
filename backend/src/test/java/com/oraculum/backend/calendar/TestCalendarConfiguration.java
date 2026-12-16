package com.oraculum.backend.calendar;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

/** Troca o cliente real do Google pelo simulado nos testes de integração do calendário. */
@TestConfiguration
public class TestCalendarConfiguration {
    public static final FakeGoogleCalendarClient FAKE = new FakeGoogleCalendarClient();

    @Bean
    @Primary
    GoogleCalendarClient fakeGoogleCalendarClient() {
        return FAKE;
    }
}
