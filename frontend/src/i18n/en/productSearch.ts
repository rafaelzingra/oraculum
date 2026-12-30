import type { productSearchPt } from '../pt/productSearch'

export const productSearchEn: Record<keyof typeof productSearchPt, string> = {
  'product_search.placeholder': 'Type to search',
  'product_search.results': '{count} results',
  'product_search.results_one': '1 result',
  'product_search.none': 'No product found',
  'product_search.more': 'Type more to see the others',
  'product_search.in_list': 'already on the list',
  'product_search.in_list_done': 'already on the list, bought',
  'product_search.new': 'new',
  'product_search.register': 'Add in Products',
  'product_search.quick_add': 'Add «{name}»',
  'product_search.retry': 'Try again',
  'product_search.quick_adding': 'Adding…',
  'product_search.quick_failed': 'Could not add right now. Try again.',
}
