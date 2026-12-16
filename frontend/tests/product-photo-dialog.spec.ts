import { expect, test, type Page } from '@playwright/test'
import { openShopping, openProductCard } from './helpers'

// Feature 041, US2: diálogo "Photo" do catálogo (trocar, usar o ícone, remover e erro), com mocks e celular.

const photo = '/families/me/products/00000000-0000-4000-8000-000000000011/photo/image?v=1'
const other = 'https://images.openfoodfacts.org/photo/2/rice_150.jpg'
const stored = '/families/me/products/00000000-0000-4000-8000-000000000011/photo/image?v=2'
const rice = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade',
  photoUrl: photo, photoPending: false, photographer: 'Ann', photographerUrl: 'https://world.openfoodfacts.org/product/ann-1/' }
const options = [
  { sourceId: '2', url: other, photographer: 'Bob', photographerUrl: 'https://world.openfoodfacts.org/product/bob-1/', sourceUrl: 'https://world.openfoodfacts.org/product/2/' },
  { sourceId: '3', url: 'https://images.openfoodfacts.org/photo/3/rice_150.jpg', photographer: 'Cy',
    photographerUrl: 'https://world.openfoodfacts.org/product/cy-1/', sourceUrl: 'https://world.openfoodfacts.org/product/3/' },
]
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')

const noHorizontalScroll = (target: Page) => target.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

async function setup(page: Page, optionsStatus = 200) {
  const calls = { puts: [] as unknown[], deletes: 0, optionGets: 0 }
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [rice] }))
  await page.route(/\/photo\/image|images\.openfoodfacts\.org/, (r) => r.fulfill({ contentType: 'image/png', body: png }))
  await page.route('**/families/me/products/*/photo-options', (r) => {
    calls.optionGets++
    return optionsStatus === 200 ? r.fulfill({ json: options })
      : r.fulfill({ status: optionsStatus, json: { error: 'Fotos indisponíveis.', code: 'PHOTOS_UNAVAILABLE' } })
  })
  await page.route('**/families/me/products/*/photo', (r) => {
    if (r.request().method() === 'PUT') {
      const body = r.request().postDataJSON() as { url: string; photographer: string; photographerUrl: string }
      calls.puts.push(body)
      return r.fulfill({ json: { photoUrl: stored, photographer: body.photographer, photographerUrl: body.photographerUrl } })
    }
    calls.deletes++
    return r.fulfill({ status: 204 })
  })
  await page.goto('/')
  await openShopping(page, 'Products')
  await openProductCard(page, /^Rice, /)
  return calls
}

const photoButton = (page: Page) => page.getByRole('button', { name: /^Photo Rice, / })
const photoDialog = (page: Page) => page.getByRole('dialog', { name: 'Photo for Rice' })

test.describe('photo dialog', () => {
  test('lists options with 44 px targets and swaps the photo', async ({ page }) => {
    const calls = await setup(page)
    await photoButton(page).click()
    const dialog = page.getByRole('dialog', { name: 'Photo for Rice' })
    await expect(dialog.getByRole('button', { name: 'Use photo by Bob' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Use icon' })).toBeVisible()
    await expect(dialog.getByRole('link', { name: 'Open Food Facts' })).toHaveAttribute('href', 'https://world.openfoodfacts.org')
    for (const button of await dialog.getByRole('button').all()) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    expect(await noHorizontalScroll(page)).toBe(true)
    await dialog.getByRole('button', { name: 'Use photo by Bob' }).click()
    await expect(dialog).toHaveCount(0)
    expect(calls.puts).toEqual([{ url: other, photographer: 'Bob', photographerUrl: 'https://world.openfoodfacts.org/product/bob-1/',
      sourceUrl: 'https://world.openfoodfacts.org/product/2/' }])
    await expect(page.locator('#products img.product-thumb')).toHaveAttribute('src', stored)
  })

  test('"Use icon" and "Remove photo" remove the photo and show the category icon', async ({ page }) => {
    const calls = await setup(page)
    await photoButton(page).click()
    await page.getByRole('button', { name: 'Remove photo' }).click()
    await expect(photoDialog(page)).toHaveCount(0)
    await expect(page.locator('#products .product-thumb--icon')).toHaveText('🍚')
    expect(calls.deletes).toBe(1)
    await expect(page.getByText('Photos:')).toHaveCount(0)

    await photoButton(page).click()
    await expect(page.getByRole('button', { name: 'Remove photo' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Use icon' }).click()
    await expect(photoDialog(page)).toHaveCount(0)
    expect(calls.deletes).toBe(2)
  })

  test('shows the error when photos cannot be loaded and closes without changes', async ({ page }) => {
    const calls = await setup(page, 502)
    await photoButton(page).click()
    await expect(page.getByText('Could not load photos. Try again.')).toBeVisible()
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect.poll(() => calls.optionGets).toBe(2)
    await page.getByRole('button', { name: 'Close photos' }).click()
    await expect(photoDialog(page)).toHaveCount(0)
    expect(calls.puts).toEqual([])
    expect(calls.deletes).toBe(0)
    await expect(page.locator('#products img.product-thumb')).toHaveAttribute('src', photo)
  })
})
