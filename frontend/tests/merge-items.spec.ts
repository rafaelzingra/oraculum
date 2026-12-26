import { expect, test } from '@playwright/test'
import { mergeItems } from '../src/utils/mergeItems'
import type { ShoppingListItem } from '../src/types/shoppingList'

// Feature 076: unitários sem `page`.
function item(id: string, extra: Partial<ShoppingListItem> = {}): ShoppingListItem {
  return { id, productId: `p-${id}`, name: `Item ${id}`, category: 'pantry_staples', unit: 'unidade', status: 'necessary', fixed: false, ...extra }
}

test.describe('mergeItems', () => {
  test('equal lists return the same reference', () => {
    const current = [item('a'), item('b')]
    expect(mergeItems(current, [item('a'), item('b')])).toBe(current)
  })

  test('equal content in a different server order keeps the current order and reference', () => {
    const current = [item('a'), item('b')]
    expect(mergeItems(current, [item('b'), item('a')])).toBe(current)
  })

  test('items that stay keep their position, including one added locally', () => {
    const current = [item('a'), item('local'), item('b')]
    const merged = mergeItems(current, [item('b'), item('local'), item('a')])
    expect(merged).toBe(current)
  })

  test('new items go to the end in server order', () => {
    const current = [item('a')]
    expect(mergeItems(current, [item('z'), item('a'), item('y')]).map((entry) => entry.id)).toEqual(['a', 'z', 'y'])
  })

  test('removed items leave', () => {
    const current = [item('a'), item('b'), item('c')]
    expect(mergeItems(current, [item('c'), item('a')]).map((entry) => entry.id)).toEqual(['a', 'c'])
  })

  test('status and fixed changes take the server value in the same position and reuse the rest', () => {
    const current = [item('a'), item('b'), item('c')]
    const merged = mergeItems(current, [item('a'), item('b', { status: 'completed', fixed: true }), item('c')])
    expect(merged.map((entry) => entry.id)).toEqual(['a', 'b', 'c'])
    expect(merged[0]).toBe(current[0])
    expect(merged[1]).toMatchObject({ status: 'completed', fixed: true })
    expect(merged[2]).toBe(current[2])
  })

  test('empty server list empties the list', () => {
    expect(mergeItems([item('a')], [])).toEqual([])
  })
})
