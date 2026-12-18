import { expect, test } from '@playwright/test'
import { categoryTone, categoryTones } from '../src/components/ProductThumb'
import { pastelTones } from '../src/components/avatars'
import { categoryEmoji, productCategories } from '../src/types/product'

// Feature 053, Q9: toda categoria tem emoji e fundo pastel.
test('every product category has an emoji and a pastel background', () => {
  for (const { code } of productCategories) {
    expect(categoryEmoji(code), code).not.toBe('')
    expect(pastelTones, code).toContain(categoryTones[code])
  }
  expect(Object.keys(categoryTones).sort()).toEqual(productCategories.map((category) => category.code).sort())
  expect(categoryTone('unknown')).toBe(categoryTones.other)
})
