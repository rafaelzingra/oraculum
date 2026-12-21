import type { TranslationKey } from '../i18n/translate'

export type EmojiOption = { key: string; emoji: string }
export type EmojiGroup = { key: 'health' | 'school' | 'party' | 'travel' | 'daily'; options: EmojiOption[] }

/** Emoji padrão do compromisso: não é gravado (a propriedade é removida). */
export const DEFAULT_EVENT_EMOJI = '📌'

/** Mesma lista do backend (`CalendarEmojis`); um teste confere as duas. */
export const emojiGroups: EmojiGroup[] = [
  { key: 'health', options: [
    { key: 'syringe', emoji: '💉' }, { key: 'stethoscope', emoji: '🩺' }, { key: 'pill', emoji: '💊' }, { key: 'tooth', emoji: '🦷' },
  ] },
  { key: 'school', options: [
    { key: 'backpack', emoji: '🎒' }, { key: 'books', emoji: '📚' }, { key: 'pencil', emoji: '✏️' }, { key: 'graduation', emoji: '🎓' },
  ] },
  { key: 'party', options: [
    { key: 'balloon', emoji: '🎈' }, { key: 'gift', emoji: '🎁' }, { key: 'party', emoji: '🎉' }, { key: 'cake', emoji: '🍰' },
  ] },
  { key: 'travel', options: [
    { key: 'plane', emoji: '✈️' }, { key: 'car', emoji: '🚗' }, { key: 'beach', emoji: '🏖️' }, { key: 'luggage', emoji: '🧳' },
  ] },
  { key: 'daily', options: [
    { key: 'star', emoji: '⭐' }, { key: 'heart', emoji: '❤️' }, { key: 'soccer', emoji: '⚽' }, { key: 'dog', emoji: '🐶' },
    { key: 'cart', emoji: '🛒' }, { key: 'wrench', emoji: '🔧' }, { key: 'briefcase', emoji: '💼' }, { key: 'dinner', emoji: '🍽️' },
  ] },
]

export const eventEmojiList: string[] = emojiGroups.flatMap((group) => group.options.map((option) => option.emoji))

export const emojiNameKey = (key: string) => `emoji.${key}` as TranslationKey
