type Offer = {
  status?: string
  category?: string
  stock?: number
  sbisId?: string | number
  stockUpdatedAt?: string
  inStock?: boolean
  sales?: { backorder?: boolean; leadTime?: string; showQuantity?: boolean }
}

export function availability(p: Offer) {
  function state(label: string, action: string, schema?: string, orderable = false) {
    return { label, action, schema: schema ? 'https://schema.org/' + schema : undefined, orderable }
  }
  if (p.status === 'discontinued') return state('Снят с производства', 'Подобрать аналог', 'Discontinued')
  if (p.status === 'archive') return state('Архив', 'Подобрать аналог', 'Discontinued')
  if (p.category === 'services') return state('', 'Заказать', undefined, true)
  // The legacy importer stamped missing balances as zero and retained old positives.
  const available = p.sbisId != null && p.stockUpdatedAt ? undefined
    : typeof p.stock === 'number' ? p.stock > 0 : p.inStock
  if (available === undefined && p.sales?.backorder === false) return state('Уточните наличие', 'Оставить заявку')
  if (available) {
    const count = p.sales?.showQuantity && p.stock ? ' · ' + p.stock + ' шт.' : ''
    return state('В наличии' + count, 'Купить', 'InStock', true)
  }
  if (p.sales?.backorder === false) return state('Нет в наличии', 'Уточнить поступление', 'OutOfStock')
  const lead = p.sales?.leadTime?.trim()
  return state(lead ? 'Под заказ · ' + lead : 'Под заказ', 'Заказать', 'BackOrder', true)
}
