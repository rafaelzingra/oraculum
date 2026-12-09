import { expect, test, type Page } from '@playwright/test'

const id = 'c4044342-d9f1-4291-b839-5aa9a476d103'

async function setup(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
}

test('creates normalized stores, confirms each identity and cancels without sending', async ({ page }) => {
  await setup(page)
  let submissions = 0
  await page.route('**/families/me/stores', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    submissions++
    expect(route.request().postDataJSON()).toEqual({ name: 'Green  Tea' })
    return route.fulfill({ status: 201, json: { id, name: 'Green  Tea' } })
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Markets', exact: true }).click()
  await page.getByLabel('Store name').fill('\u0085Green  Tea\ufeff')
  await page.getByRole('button', { name: 'Add store' }).click()
  await expect(page.getByText('Store created.')).toBeVisible()
  await expect(page.getByText(id)).toBeVisible()
  await page.getByLabel('Store name').fill('Cancelled')
  await page.getByRole('button', { name: 'Cancel store' }).click()
  await expect(page.getByLabel('Store name')).toHaveValue('')
  expect(submissions).toBe(1)
})

test('distinguishes rejection and unknown, retries only the query, and warns before resubmission', async ({ page }) => {
  await setup(page)
  let writes = 0
  let reads = 0
  await page.route('**/families/me/stores', (route) => {
    if (route.request().method() === 'GET') {
      reads++
      return route.fulfill(reads === 1 ? { json: [] } : { status: 500 })
    }
    writes++
    return writes === 1
      ? route.fulfill({ status: 400, json: { code: 'MUTATION_REJECTED', error: 'Store rejected.' } })
      : route.abort('failed')
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Markets', exact: true }).click()
  await page.getByLabel('Store name').fill('Market')
  await page.getByRole('button', { name: 'Add store' }).click()
  await expect(page.getByText('Store rejected.')).toBeVisible()
  expect(reads).toBe(1)
  await page.getByRole('button', { name: 'Add store' }).click()
  await expect(page.getByText('Current state is unknown.', { exact: true })).toBeVisible()
  await expect(page.getByText(/another submission may create an additional store/i)).toBeVisible()
  expect(reads).toBe(2)
  expect(writes).toBe(2)
  await page.getByRole('button', { name: 'Add store' }).click()
  await expect.poll(() => writes).toBe(3)
})

test('requests authentication when recovery expires', async ({ page }) => {
  await setup(page)
  let reads = 0
  await page.route('**/families/me/stores', (route) => {
    if (route.request().method() === 'POST') return route.fulfill({ status: 500 })
    return ++reads === 1 ? route.fulfill({ json: [] }) : route.fulfill({ status: 401 })
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Markets', exact: true }).click()
  await page.getByLabel('Store name').fill('Market')
  await page.getByRole('button', { name: 'Add store' }).click()
  await expect(page.getByText('Current state is unknown. Please sign in again.')).toBeVisible()
})

test('does not claim the session expired when store access is forbidden but the session is valid', async ({ page }) => {
  await setup(page)
  await page.route('**/families/me/stores', (route) => route.fulfill({ status: 403 }))
  await page.goto('/')
  await page.getByRole('link', { name: 'Markets', exact: true }).click()
  await expect(page.getByText('Could not load stores. Access unavailable.')).toBeVisible()
  await expect(page.getByText(/sign in again/i)).toHaveCount(0)
  await page.getByLabel('Store name').fill('Market')
  await page.getByRole('button', { name: 'Add store' }).click()
  await expect(page.getByText('Outcome unknown. Access to stores is unavailable.')).toBeVisible()
  await expect(page.getByText(/sign in again/i)).toHaveCount(0)
})

test('requests sign-in when a forbidden store response accompanies an expired session', async ({ page }) => {
  await setup(page)
  let expired = false
  await page.route('**/auth/me', (route) => expired
    ? route.fulfill({ status: 403 })
    : route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me/stores', (route) => route.fulfill({ status: 403 }))
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Markets', exact: true })).toBeVisible()
  expired = true
  await page.getByRole('link', { name: 'Markets', exact: true }).click()
  await expect(page.getByText('Please sign in again.')).toBeVisible()
})

test('prevents overlapping submissions during initial loading and recovery', async ({ page }) => {
  await setup(page)
  let releaseInitial: () => void = () => {}
  let releaseRecovery: () => void = () => {}
  const initial = new Promise<void>((resolve) => { releaseInitial = resolve })
  const recovery = new Promise<void>((resolve) => { releaseRecovery = resolve })
  let reads = 0
  let writes = 0
  await page.route('**/families/me/stores', async (route) => {
    if (route.request().method() === 'POST') {
      writes++
      return route.fulfill({ status: 201, json: { id, name: 'Incorrect' } })
    }
    reads++
    if (reads === 1) await initial
    else await recovery
    return route.fulfill({ json: [] })
  })
  try {
    await page.goto('/')
    await page.getByRole('link', { name: 'Markets', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Add store' })).toBeDisabled()
    releaseInitial()
    await expect(page.getByRole('button', { name: 'Add store' })).toBeEnabled()
    await page.getByLabel('Store name').fill('Market')
    await page.getByRole('button', { name: 'Add store' }).click()
    await expect.poll(() => reads).toBe(2)
    await expect(page.getByRole('button', { name: 'Add store' })).toBeDisabled()
    expect(writes).toBe(1)
    releaseRecovery()
    await expect(page.getByText('Outcome unknown.', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add store' })).toBeEnabled()
    expect(writes).toBe(1)
  } finally {
    releaseInitial()
    releaseRecovery()
  }
})

test('does not let a response from a previous page overwrite the current page', async ({ page }) => {
  await setup(page)
  let release: () => void = () => {}
  const pending = new Promise<void>((resolve) => { release = resolve })
  let reads = 0
  await page.route('**/families/me/stores', async (route) => {
    if (route.request().method() === 'GET') {
      reads++
      return route.fulfill({ json: [] })
    }
    await pending
    return route.fulfill({ status: 201, json: { id, name: 'Old market' } })
  })
  try {
    await page.goto('/')
    await page.getByRole('link', { name: 'Markets', exact: true }).click()
    await page.getByLabel('Store name').fill('Old market')
    await page.getByRole('button', { name: 'Add store' }).click()
    await page.getByRole('link', { name: 'Family', exact: true }).click()
    await page.getByRole('link', { name: 'Markets', exact: true }).click()
    await expect.poll(() => reads).toBe(2)
    release()
    await expect(page.getByText('No stores yet.')).toBeVisible()
    await expect(page.getByText('Old market', { exact: true })).toHaveCount(0)
    await expect(page.getByText('Store created.')).toHaveCount(0)
  } finally {
    release()
  }
})
