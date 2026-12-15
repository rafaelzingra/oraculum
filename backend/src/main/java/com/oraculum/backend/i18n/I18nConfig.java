package com.oraculum.backend.i18n;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.support.ResourceBundleMessageSource;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

/** Idioma da requisição: cabeçalho que comece com "en" vale inglês; qualquer outro, inclusive ausente, vale português. */
@Configuration
public class I18nConfig {
    static final Locale PT = Locale.forLanguageTag("pt");
    static final Locale EN = Locale.forLanguageTag("en");

    @Bean
    MessageSource messageSource() {
        ResourceBundleMessageSource source = new ResourceBundleMessageSource();
        source.setBasename("messages");
        source.setDefaultEncoding(StandardCharsets.UTF_8.name());
        source.setFallbackToSystemLocale(false);
        source.setDefaultLocale(PT);
        return source;
    }

    @Bean
    LocaleResolver localeResolver() {
        AcceptHeaderLocaleResolver resolver = new AcceptHeaderLocaleResolver() {
            @Override
            public Locale resolveLocale(HttpServletRequest request) {
                return languageOf(request.getHeader("Accept-Language"));
            }
        };
        resolver.setDefaultLocale(PT);
        return resolver;
    }

    static Locale languageOf(String header) {
        if (header != null && header.trim().toLowerCase(Locale.ROOT).startsWith("en")) {
            return EN;
        }
        return PT;
    }
}
