import { expect, test } from '@playwright/test'
import { avatarFor, avatarEmojis, pastelTones } from '../src/components/avatars'
import { eventEmoji, type AgendaKind } from '../src/components/eventEmoji'
import { greetingFor } from '../src/components/greeting'

// Feature 053: lógica pura dos componentes de apresentação, sem navegador.

test('greeting follows the local hour', () => {
  const at = (hour: number, minute = 0) => greetingFor(new Date(2026, 11, 13, hour, minute)).key
  expect(at(4, 59)).toBe('dashboard.greeting_evening')
  expect(at(5)).toBe('dashboard.greeting_morning')
  expect(at(11, 59)).toBe('dashboard.greeting_morning')
  expect(at(12)).toBe('dashboard.greeting_afternoon')
  expect(at(17, 59)).toBe('dashboard.greeting_afternoon')
  expect(at(18)).toBe('dashboard.greeting_evening')
  expect(at(0)).toBe('dashboard.greeting_evening')
  expect(greetingFor(new Date(2026, 11, 13, 8)).emoji).toBe('☀️')
  expect(greetingFor(new Date(2026, 11, 13, 14)).emoji).toBe('🌤️')
  expect(greetingFor(new Date(2026, 11, 13, 22)).emoji).toBe('🌙')
})

test('avatar is stable per id and always valid', () => {
  const id = '00000000-0000-4000-8000-000000000001'
  expect(avatarFor(id)).toEqual(avatarFor(id))
  for (let n = 0; n < 50; n += 1) {
    const { emoji, tone } = avatarFor(crypto.randomUUID())
    expect(avatarEmojis).toContain(emoji)
    expect(pastelTones).toContain(tone)
  }
})

test('each agenda kind has its own emoji', () => {
  const kinds: AgendaKind[] = ['event', 'bill', 'birthday', 'holiday']
  expect(kinds.map((kind) => eventEmoji(kind))).toEqual(['📌', '💡', '🎂', '🎉'])
})

test('the emoji of the data wins over the default of the kind, and empty falls back', () => {
  expect(eventEmoji('event', '💉')).toBe('💉')
  expect(eventEmoji('event', '')).toBe('📌')
  expect(eventEmoji('holiday', '🎄')).toBe('🎄')
  expect(eventEmoji('holiday', undefined)).toBe('🎉')
  expect(eventEmoji('birthday', '')).toBe('🎂')
})
