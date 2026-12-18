package com.oraculum.backend.i18n;

import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Component;

/** Resolve textos pelo idioma da requisição atual (feature 044). Texto sem chave conhecida volta como veio. */
@Component
public class Messages {
    private static volatile MessageSource source;

    public Messages(MessageSource messageSource) {
        source = messageSource;
    }

    public static String text(String key, Object... args) {
        if (key == null || source == null) {
            return key;
        }
        return source.getMessage(key, args.length == 0 ? null : args, key, LocaleContextHolder.getLocale());
    }

    public static String text(java.util.Locale locale, String key, Object... args) {
        return source.getMessage(key, args.length == 0 ? null : args, key, locale);
    }
}
