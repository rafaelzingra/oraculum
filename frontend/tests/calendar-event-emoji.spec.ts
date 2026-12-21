import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { dayEventEmoji } from '../src/services/calendarDates'
import { eventEmojiList, emojiGroups } from '../src/components/eventEmojis'
import { dayButton, dayDialog, noHorizontalScroll, openDay, openEvent, setupCalendar, type MockEvent } from './calendar-support'
import type { CalendarEvent } from '../src/types/calendar'
import { pt } from '../src/i18n/pt'
import { en } from '../src/i18n/en'

// Feature 059: emoji do compromisso e dos feriados.

const timed = (id: string, title: string, start: string, emoji: string, done = false): MockEvent =>
  ({ id, title, allDay: false, start: `2026-12-15T${start}:00-03:00`, end: `2026-12-15T${start.slice(0, 2)}:59:00-03:00`, emoji, done })
const allDay = (id: string, title: string, emoji: string): MockEvent =>
  ({ id, title, allDay: true, start: '2026-12-15', end: '2026-12-16', emoji })
const asEvent = (event: MockEvent) => ({ description: '', done: false, emoji: '', ...event }) as CalendarEvent

test('the list has the 24 emojis of the backend, in the same set', () => {
  const java = readFileSync(new URL('../../backend/src/main/java/com/oraculum/backend/calendar/CalendarEmojis.java', import.meta.url), 'utf8')
  const block = java.slice(java.indexOf('Set.of('), java.indexOf(');', java.indexOf('Set.of(')))
  const backend = [...block.matchAll(/"([^"]+)"/g)].map((match) => match[1])
  expect(backend).toHaveLength(24)
  expect(new Set(eventEmojiList)).toEqual(new Set(backend))
  expect(eventEmojiList).toHaveLength(24)
})

test('every emoji and group name exists in both dictionaries', () => {
  for (const dictionary of [pt, en] as Record<string, string>[]) {
    for (const group of emojiGroups) {
      expect(dictionary[`emoji.group.${group.key}`]).toBeTruthy()
      for (const option of group.options) expect(dictionary[`emoji.${option.key}`]).toBeTruthy()
    }
    expect(dictionary['emoji.label']).toBeTruthy()
    expect(dictionary['emoji.default']).toBeTruthy()
  }
})

test('the day mark uses the first not-done event (all-day first), or the first when all are done', () => {
  const [a, b, c] = [allDay('a', 'A', '🎈'), timed('b', 'B', '09:00', '💉'), timed('c', 'C', '10:00', '')]
  expect(dayEventEmoji([a, b, c].map(asEvent))).toBe('🎈')
  expect(dayEventEmoji([{ ...a, done: true }, b, c].map(asEvent))).toBe('💉')
  expect(dayEventEmoji([{ ...a, done: true }, { ...b, done: true }].map(asEvent))).toBe('🎈')
  expect(dayEventEmoji([{ ...b, emoji: '' }].map(asEvent))).toBeUndefined()
  expect(dayEventEmoji([])).toBeUndefined()
})

test.describe('emoji in the lists', () => {
  test('shows the emoji in the grid mark, the day window, Coming up; no emoji uses the pin; holidays from the backend', async ({ page }) => {
    await setupCalendar(page, {
      events: { '2026-11-29': [timed('e1', 'Vaccine', '09:00', '💉'), timed('e2', 'Plain', '10:00', ''), { ...allDay('e3', 'Trip', '✈️'), start: '2026-12-16', end: '2026-12-17' }] },
      special: { '2026-11-29': [{ date: '2026-12-25', kind: 'HOLIDAY', title: 'Christmas Day', emoji: '🎄' }, { date: '2026-12-18', kind: 'HOLIDAY', title: 'Other', emoji: '' }] },
    })
    await page.goto('/#calendar')
    await expect(dayButton(page, '15 December 2026')).toContainText('💉')
    await expect(dayButton(page, '16 December 2026')).toContainText('✈️')
    await expect(dayButton(page, '25 December 2026')).toContainText('🎄')
    await expect(dayButton(page, '18 December 2026')).toContainText('🎉')
    const upcoming = page.getByRole('region', { name: 'Coming up' })
    await expect(upcoming.getByRole('listitem').filter({ hasText: 'Vaccine' })).toContainText('💉')
    await expect(upcoming.getByRole('listitem').filter({ hasText: 'Plain' })).toContainText('📌')
    await openDay(page, '15 December 2026')
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Vaccine' })).toContainText('💉')
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Plain' })).toContainText('📌')
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('the day mark shows the first not-done emoji', async ({ page }) => {
    await setupCalendar(page, { events: { '2026-11-29': [timed('e1', 'Vaccine', '09:00', '💉', true), timed('e2', 'Plain', '10:00', '🎒')] } })
    await page.goto('/#calendar')
    await expect(dayButton(page, '15 December 2026')).toContainText('🎒')
  })
})

test.describe('emoji grid in the form', () => {
  test('creates with the chosen emoji, with keyboard, and the default sends no emoji', async ({ page }) => {
    const mock = await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await page.getByRole('button', { name: '+ Event' }).click()
    const form = page.getByRole('form', { name: 'New event' })
    const group = form.getByRole('radiogroup', { name: 'Event icon' })
    await expect(group.getByRole('radio')).toHaveCount(25)
    await expect(group.getByRole('radio', { name: 'Default' })).toHaveAttribute('aria-checked', 'true')
    const syringe = group.getByRole('radio', { name: 'Vaccine' })
    await syringe.click()
    await expect(syringe).toHaveAttribute('aria-checked', 'true')
    await syringe.press('ArrowRight')
    await expect(group.getByRole('radio', { name: 'Doctor' })).toHaveAttribute('aria-checked', 'true')
    await expect(group.getByRole('radio', { name: 'Doctor' })).toBeFocused()
    expect(await noHorizontalScroll(page)).toBe(true)
    const box = await group.getByRole('radio', { name: 'Doctor' }).boundingBox()
    expect(box?.width).toBeGreaterThanOrEqual(44)
    expect(box?.height).toBeGreaterThanOrEqual(44)
    await form.getByLabel('Title').fill('Check-up')
    await form.getByLabel('All day').check()
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(dayDialog(page).getByRole('listitem')).toContainText('🩺')
    expect(mock.posts).toEqual([{ title: 'Check-up', date: '2026-12-15', allDay: true, emoji: '🩺' }])

    await page.getByRole('button', { name: '+ Event' }).click()
    const second = page.getByRole('form', { name: 'New event' })
    await second.getByLabel('Title').fill('Plain');
    await second.getByLabel('All day').check()
    await second.getByRole('button', { name: 'Save event' }).click()
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Plain' })).toContainText('📌')
    expect(mock.posts[1]).toEqual({ title: 'Plain', date: '2026-12-15', allDay: true })
  })

  test('edit opens with the current emoji, changes it and goes back to the default (PUT without emoji)', async ({ page }) => {
    const mock = await setupCalendar(page, { events: { '2026-11-29': [timed('e1', 'Dentist', '10:00', '🦷')] } })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await openEvent(page, 'Dentist')
    await dayDialog(page).getByRole('button', { name: 'Edit Dentist' }).click()
    const form = page.getByRole('form', { name: 'Edit event' })
    const group = form.getByRole('radiogroup', { name: 'Event icon' })
    await expect(group.getByRole('radio', { name: 'Dentist' })).toHaveAttribute('aria-checked', 'true')
    await group.getByRole('radio', { name: 'Balloon' }).click()
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(dayDialog(page).getByRole('listitem')).toContainText('🎈')
    expect(mock.puts[0].body.emoji).toBe('🎈')

    await openEvent(page, 'Dentist')
    await dayDialog(page).getByRole('button', { name: 'Edit Dentist' }).click()
    const again = page.getByRole('form', { name: 'Edit event' })
    await again.getByRole('radio', { name: 'Default' }).click()
    await again.getByRole('button', { name: 'Save event' }).click()
    await expect(dayDialog(page).getByRole('listitem')).toContainText('📌')
    expect(mock.puts[1].body).not.toHaveProperty('emoji')
  })

  test('is readable in Portuguese and in the dark theme at 360 px', async ({ page }) => {
    await page.context().addInitScript(() => window.localStorage.setItem('oraculum.language', 'pt'))
    await setupCalendar(page)
    await page.addInitScript(() => window.localStorage.setItem('oraculum.theme', 'dark'))
    await page.goto('/#calendar')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await dayButton(page, '15 de dezembro de 2026').click()
    await page.getByRole('button', { name: '+ Evento' }).click()
    const group = page.getByRole('radiogroup', { name: 'Ícone do compromisso' })
    await expect(group.getByRole('radio', { name: 'Vacina' })).toBeVisible()
    expect(await noHorizontalScroll(page)).toBe(true)
  })
})
