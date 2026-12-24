package com.oraculum.backend.calendar;

import java.util.Set;

/** Lista fixa de emojis que um compromisso pode ter (Feature 059). O frontend mantém a mesma lista em eventEmojis.ts. */
final class CalendarEmojis {
    static final Set<String> ALL = Set.of(
            "💉", "🩺", "💊", "🦷",
            "🎒", "📚", "✏️", "🎓",
            "🎈", "🎁", "🎉", "🍰",
            "✈️", "🚗", "🏖️", "🧳",
            "⭐", "❤️", "⚽", "🐶", "🛒", "🔧", "💼", "🍽️");

    private CalendarEmojis() {
    }

    static boolean valid(String emoji) {
        return emoji != null && ALL.contains(emoji);
    }

    /** O emoji da lista, ou vazio (ausente ou desconhecido). */
    static String clean(String emoji) {
        return valid(emoji) ? emoji : "";
    }
}
