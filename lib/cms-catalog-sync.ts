import { timingSafeEqual } from 'node:crypto'
import type { Product } from '@/data/products'

const SITE_KEY = 'worldcashbox'
const DEFAULT_BATCH = 100

export type CmsBulkUpsertResult = {
  created: number
  updated: number
  unchanged: number
  revision_ids: string[]
}

export type CmsSbisSyncResult = {
  updated: number
  unchanged: number
  missing: number
  revision_ids: string[]
}

function requireEnv(name: string): string {
  const value = (process.env[name] || '').trim()
  if (!value) {
    throw new Error(`${name} is not configured`)
  }
  return value
}

export function requireCmsCatalogSyncConfig(): {
  baseUrl: string
  secret: string
  siteKey: string
} {
  const secret = requireEnv('CMS_SBIS_SYNC_SECRET')
  if (secret.length < 32) {
    throw new Error('CMS_SBIS_SYNC_SECRET must be at least 32 characters')
  }
  const baseUrl = requireEnv('CMS_CATALOG_SYNC_URL').replace(/\/$/, '')
  return { baseUrl, secret, siteKey: SITE_KEY }
}

export function authorizeSiteSbisRequest(
  authorization: string | null,
  isAdmin: boolean,
): boolean {
  if (isAdmin) return true
  const expected = (process.env.SBIS_SITE_SYNC_SECRET || '').trim()
  if (expected.length < 32) return false
  if (!authorization) return false
  const [scheme, token] = authorization.split(' ')
  if (scheme?.toLowerCase() !== 'bearer' || !token) return false
  const provided = Buffer.from(token)
  const wanted = Buffer.from(expected)
  if (provided.length !== wanted.length) return false
  return timingSafeEqual(provided, wanted)
}

export function productToCmsPayload(product: Product): Record<string, unknown> {
  const gallery = (product as Product & { gallery?: unknown }).gallery
  const payload: Record<string, unknown> = {
    id: product.id,
    name: product.name,
    category: product.category,
    description: product.description || product.name,
    features: Array.isArray(product.features) ? product.features : [],
    gallery: Array.isArray(gallery) ? gallery : [],
  }
  if (product.subcategory) payload.subcategory = product.subcategory
  if (typeof product.price === 'number') payload.price = product.price
  if (product.image) payload.image = product.image
  if (Array.isArray(product.images) && product.images.length > 0) {
    payload.images = product.images
  }
  if (product.specifications) payload.specifications = product.specifications
  if (product.variantGroupId) payload.variantGroupId = product.variantGroupId
  if (product.variantLabel) payload.variantLabel = product.variantLabel
  if (typeof product.isVariantDefault === 'boolean') {
    payload.isVariantDefault = product.isVariantDefault
  }
  if (product.sbisId !== undefined) payload.sbisId = product.sbisId
  if (typeof product.sbisPriceListId === 'number') {
    payload.sbisPriceListId = product.sbisPriceListId
  }
  if (product.priceUpdatedAt) payload.priceUpdatedAt = product.priceUpdatedAt
  if (typeof product.stock === 'number') payload.stock = product.stock
  if (typeof product.inStock === 'boolean') payload.inStock = product.inStock
  if (product.stockUpdatedAt) payload.stockUpdatedAt = product.stockUpdatedAt
  if (product.sbisWarehouseId) payload.sbisWarehouseId = product.sbisWarehouseId
  if (product.createdAt) payload.createdAt = product.createdAt
  return payload
}

async function requestCmsJson<T>(
  path: string,
  init: RequestInit,
): Promise<T> {
  const { baseUrl, secret } = requireCmsCatalogSyncConfig()
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${secret}`)
  headers.set('Accept', 'application/json')
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  })
  const text = await response.text()
  let parsed: unknown = null
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    parsed = null
  }
  if (!response.ok) {
    const code =
      parsed &&
      typeof parsed === 'object' &&
      parsed !== null &&
      'error' in parsed &&
      typeof (parsed as { error?: { code?: string } }).error?.code === 'string'
        ? (parsed as { error: { code: string } }).error.code
        : `http_${response.status}`
    if (code === 'revision_conflict') {
      throw new Error('Товар изменился во время импорта. Запустите импорт снова.')
    }
    throw new Error(`CMS catalog request failed: ${code}`)
  }
  return parsed as T
}

async function postCmsJson<T>(path: string, body: unknown): Promise<T> {
  return requestCmsJson<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

type CmsProductEntry = {
  content_type: string
  entry_key: string
  current_revision: { id: string; payload: Record<string, unknown> } | null
}

export type CmsProduct = Product & { _cmsRevisionId: string }

export async function cmsListProducts(): Promise<CmsProduct[]> {
  const { siteKey } = requireCmsCatalogSyncConfig()
  const entries = await requestCmsJson<CmsProductEntry[]>(
    `/api/v1/sites/${siteKey}/products/sbis-sync-source`,
    { method: 'GET' },
  )
  return entries.map((entry) => {
    const payload = entry.current_revision?.payload
    const productId = payload?.id
    if (
      !payload ||
      entry.content_type !== 'product' ||
      typeof productId !== 'string' ||
      entry.entry_key !== `product:${productId}` ||
      typeof entry.current_revision?.id !== 'string' ||
      typeof payload.name !== 'string' ||
      typeof payload.category !== 'string'
    ) {
      throw new Error('CMS returned an invalid product entry')
    }
    return { ...payload, _cmsRevisionId: entry.current_revision.id } as unknown as CmsProduct
  })
}

export async function cmsBulkUpsertProducts(
  products: Product[],
  options: { batchSize?: number; expectedRevisions?: Map<string, string> } = {},
): Promise<CmsBulkUpsertResult> {
  const { siteKey } = requireCmsCatalogSyncConfig()
  const batchSize = options.batchSize ?? DEFAULT_BATCH
  const totals: CmsBulkUpsertResult = {
    created: 0,
    updated: 0,
    unchanged: 0,
    revision_ids: [],
  }
  for (let i = 0; i < products.length; i += batchSize) {
    const slice = products.slice(i, i + batchSize).map((product) => ({
      ...productToCmsPayload(product),
      ...(options.expectedRevisions ? { _expected_revision_id: options.expectedRevisions.get(product.id) ?? null } : {}),
    }))
    const result = await postCmsJson<CmsBulkUpsertResult>(
      `/api/v1/sites/${siteKey}/products/bulk-upsert`,
      { items: slice },
    )
    totals.created += result.created || 0
    totals.updated += result.updated || 0
    totals.unchanged += result.unchanged || 0
    if (Array.isArray(result.revision_ids)) {
      totals.revision_ids.push(...result.revision_ids)
    }
  }
  return totals
}

export async function cmsSbisSyncProducts(
  items: Array<Record<string, unknown>>,
  options: { batchSize?: number } = {},
): Promise<CmsSbisSyncResult> {
  const { siteKey } = requireCmsCatalogSyncConfig()
  const batchSize = options.batchSize ?? DEFAULT_BATCH
  const totals: CmsSbisSyncResult = {
    updated: 0,
    unchanged: 0,
    missing: 0,
    revision_ids: [],
  }
  for (let i = 0; i < items.length; i += batchSize) {
    const slice = items.slice(i, i + batchSize)
    const result = await postCmsJson<CmsSbisSyncResult>(
      `/api/v1/sites/${siteKey}/products/sbis-sync`,
      { items: slice },
    )
    totals.updated += result.updated || 0
    totals.unchanged += result.unchanged || 0
    totals.missing += result.missing || 0
    if (Array.isArray(result.revision_ids)) {
      totals.revision_ids.push(...result.revision_ids)
    }
  }
  return totals
}
