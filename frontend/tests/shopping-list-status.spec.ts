import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

const productId = 'a4044342-d9f1-4291-b839-5aa9a476d103'
const itemId = 'b4044342-d9f1-4291-b839-5aa9a476d103'
const product = { id: productId, name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
type ListItem = typeof product & { id: string; productId: string; status: 'necessary' | 'completed'; fixed: boolean }

async function authenticatedFamily(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: [product] }))
}

test('changes status in both directions and removes only the list item', async ({ page }) => {
  let item: ListItem | null = { ...product, id: itemId, productId, status: 'necessary', fixed: false }
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: item ? [item] : [] }))
  await page.route('**/families/me/shopping-list/items/*/status', async (route) => {
    if (!item) throw new Error('Expected the list item to exist before changing status.')
    const status = route.request().postDataJSON().status
    if (status !== 'necessary' && status !== 'completed') throw new Error('Unexpected shopping list status.')
    item = { ...item, status }
    return route.fulfill({ json: item })
  })
  await page.route('**/families/me/shopping-list/items/*', async (route) => {
    if (route.request().method() !== 'DELETE') return route.fallback()
    item = null
    return route.fulfill({ json: { id: itemId, deleted: true } })
  })

  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('checkbox', { name: 'Complete Milk' }).click()
  await page.getByRole('button', { name: 'Completed (1)' }).click()
  const completed = page.getByRole('region', { name: 'Completed items' })
  await expect(completed.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('checkbox', { name: 'Mark necessary Milk' }).click()
  await expect(needed.getByRole('listitem')).toHaveCount(1)
  await needed.getByRole('button', { name: 'Milk', exact: true }).click()
  await page.getByRole('button', { name: 'Remove Milk from shopping list' }).click()
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()
})

// Feature 062 (US3): com mouse, fixar e remover ficam no botão "⋯" visível da linha.
test('opens the item menu from the visible actions button with the mouse', async ({ page }) => {
  let item: ListItem | null = { ...product, id: itemId, productId, status: 'necessary', fixed: false }
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: item ? [item] : [] }))
  await page.route('**/families/me/shopping-list/items/*', async (route) => {
    if (route.request().method() !== 'DELETE') return route.fallback()
    item = null
    return route.fulfill({ json: { id: itemId, deleted: true } })
  })

  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const actions = page.getByRole('button', { name: 'Actions for Milk' })
  await expect(actions).toBeVisible()
  await expect(actions).toHaveAttribute('aria-expanded', 'false')
  const box = await actions.boundingBox()
  expect(box!.width).toBeGreaterThanOrEqual(44)
  expect(box!.height).toBeGreaterThanOrEqual(44)
  await actions.click()
  await expect(actions).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('button', { name: 'Mark as fixed Milk' })).toBeVisible()
  await actions.click()
  await expect(page.getByRole('button', { name: 'Mark as fixed Milk' })).toBeHidden()
  await actions.click()
  await page.getByRole('button', { name: 'Remove Milk from shopping list' }).click()
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()
})

// Feature 062 (US3.3): o deslizar por toque segue igual e o clique que vem do gesto não alterna o "⋯" (followsSwipe).
test('swiping by touch opens the menu and the "⋯" tap that follows the gesture does not close it', async ({ page }) => {
  const item: ListItem = { ...product, id: itemId, productId, status: 'necessary', fixed: false }
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: [item] }))

  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const row = page.locator('.shopping-row-main')
  const actions = page.getByRole('button', { name: 'Actions for Milk' })
  const fix = page.getByRole('button', { name: 'Mark as fixed Milk' })
  const touch = (type: string, clientX: number) => row.dispatchEvent(type, { pointerType: 'touch', clientX, clientY: 10, bubbles: true })

  await touch('pointerdown', 200)
  await touch('pointerup', 100)
  await expect(actions).toHaveAttribute('aria-expanded', 'true')
  await expect(fix).toBeVisible()
  // O clique sintetizado depois do gesto é do próprio gesto: o menu continua aberto.
  await actions.dispatchEvent('click')
  await expect(actions).toHaveAttribute('aria-expanded', 'true')
  // Sem gesto antes, o toque no "⋯" alterna.
  await actions.dispatchEvent('click')
  await expect(actions).toHaveAttribute('aria-expanded', 'false')
  await expect(fix).toBeHidden()
})
