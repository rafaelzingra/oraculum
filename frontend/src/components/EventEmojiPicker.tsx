import { useRef, type KeyboardEvent } from 'react'
import { useI18n } from '../i18n/I18nContext'
import type { TranslationKey } from '../i18n/translate'
import { DEFAULT_EVENT_EMOJI, emojiGroups, emojiNameKey } from './eventEmojis'

type Props = {
  /** Emoji escolhido, ou "" para o padrão. */
  value: string
  onChange: (emoji: string) => void
}

/** Grade de emojis do compromisso: radiogroup com a opção "padrão" primeiro e as da lista fixa em grupos. */
export function EventEmojiPicker({ value, onChange }: Props) {
  const { t } = useI18n()
  const group = useRef<HTMLDivElement>(null)
  const options = [{ key: 'default', emoji: '' }, ...emojiGroups.flatMap((item) => item.options)]

  function move(event: KeyboardEvent, current: string) {
    const step = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const index = options.findIndex((option) => option.emoji === current)
    const next = options[(index + step + options.length) % options.length]
    onChange(next.emoji)
    group.current?.querySelector<HTMLElement>(`[data-emoji-key="${next.key}"]`)?.focus()
  }

  function radio(key: string, emoji: string, label: string) {
    const checked = value === emoji
    return (
      <button key={key} type="button" role="radio" aria-checked={checked} aria-label={label} data-emoji-key={key}
        tabIndex={checked ? 0 : -1} className={`emoji-option${checked ? ' emoji-option--checked' : ''}`}
        onClick={() => onChange(emoji)} onKeyDown={(event) => move(event, emoji)}>
        <span aria-hidden="true">{emoji || DEFAULT_EVENT_EMOJI}</span>
      </button>
    )
  }

  return (
    <div className="emoji-picker" role="radiogroup" aria-label={t('emoji.label')} ref={group}>
      <span className="emoji-picker-label" aria-hidden="true">{t('emoji.label')}</span>
      <div className="emoji-grid">{radio('default', '', t('emoji.default'))}</div>
      {emojiGroups.map((item) => (
        <div key={item.key} className="emoji-group">
          <span className="emoji-group-label" aria-hidden="true">{t(`emoji.group.${item.key}` as TranslationKey)}</span>
          <div className="emoji-grid">
            {item.options.map((option) => radio(option.key, option.emoji, t(emojiNameKey(option.key))))}
          </div>
        </div>
      ))}
    </div>
  )
}
