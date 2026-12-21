import type { Product } from '@/data/products'

/** Карточка каталога: один представитель группы + мета для «от» / счётчика */
export type CatalogProduct = Product & {
  catalogPriceFrom?: boolean
  catalogVariantCount?: number
}

export function normalizeVariantGroupId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const id = value.trim().toLowerCase().replace(/\s+/g, '_')
  return id || undefined
}

export function normalizeVariantLabel(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const label = value.trim()
  return label || undefined
}

export function pickVariantFields(data: Record<string, unknown>): {
  variantGroupId?: string
  variantLabel?: string
  isVariantDefault?: boolean
} {
  const variantGroupId = normalizeVariantGroupId(data.variantGroupId)
  const variantLabel = normalizeVariantLabel(data.variantLabel)
  const isVariantDefault = Boolean(data.isVariantDefault) && !!variantGroupId
  return {
    variantGroupId,
    variantLabel,
    isVariantDefault: isVariantDefault || undefined,
  }
}

/** Сбрасывает isVariantDefault у остальных SKU той же группы */
export function clearOtherVariantDefaults(
  products: Product[],
  groupId: string,
  keepProductId: string
): void {
  for (const product of products) {
    if (
      product.variantGroupId === groupId &&
      product.id !== keepProductId &&
      product.isVariantDefault
    ) {
      product.isVariantDefault = undefined
    }
  }
}

export function getVariantSiblings(
  products: Product[],
  product: Product
): Product[] {
  if (!product.variantGroupId) return []
  return products
    .filter((p) => p.variantGroupId === product.variantGroupId)
    .sort((a, b) => {
      const priceA = a.price ?? Number.POSITIVE_INFINITY
      const priceB = b.price ?? Number.POSITIVE_INFINITY
      if (priceA !== priceB) return priceA - priceB
      return a.name.localeCompare(b.name, 'ru')
    })
}

export function pickDefaultVariant(siblings: Product[]): Product | undefined {
  if (siblings.length === 0) return undefined
  const marked = siblings.find((p) => p.isVariantDefault)
  if (marked) return marked
  return siblings[0]
}

function minPrice(products: Product[]): number | undefined {
  const prices = products
    .map((p) => p.price)
    .filter((p): p is number => typeof p === 'number' && !Number.isNaN(p))
  if (prices.length === 0) return undefined
  return Math.min(...prices)
}

/**
 * Схлопывает группы модификаций: в каталоге одна карточка на variantGroupId.
 * Товары без группы остаются как есть.
 */
export function collapseProductsForCatalog(
  products: Product[], rank?: 'homeRank' | 'categoryRank',
): CatalogProduct[] {
  // Stable sort leaves unpinned products in the release order.
  if (rank) products = [...products].sort((a, b) => (a[rank] ?? 100) - (b[rank] ?? 100))
  const seenGroups = new Set<string>()
  const result: CatalogProduct[] = []

  for (const product of products) {
    const groupId = product.variantGroupId
    if (!groupId) {
      result.push({ ...product, catalogVariantCount: 1 })
      continue
    }
    if (seenGroups.has(groupId)) continue
    seenGroups.add(groupId)

    const siblings = getVariantSiblings(products, product)
    const representative = rank && product[rank] != null ? product : pickDefaultVariant(siblings) || product
    const lowest = minPrice(siblings)
    const showFrom =
      siblings.length > 1 &&
      lowest !== undefined &&
      siblings.some((s) => s.price !== lowest)

    result.push({
      ...representative,
      price: lowest !== undefined ? lowest : representative.price,
      catalogPriceFrom: showFrom || siblings.length > 1,
      catalogVariantCount: siblings.length,
    })
  }

  return result
}

export function listVariantGroupIds(products: Product[]): string[] {
  const ids = new Set<string>()
  for (const product of products) {
    if (product.variantGroupId) ids.add(product.variantGroupId)
  }
  return Array.from(ids).sort((a, b) => a.localeCompare(b))
}

export function variantDisplayTitle(product: Product): string {
  return product.variantLabel || product.name
}
