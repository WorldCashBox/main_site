import { checksum } from '../cms-release/canonical.ts'
import { ReleaseRejected } from '../cms-release/errors.ts'
import type { AssetDescriptor, MediaRef } from '../cms-release/validate.ts'

const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const HEX_RE = /^[0-9a-f]{64}$/i
const CHECKSUM_RE = /^sha256:[0-9a-f]{64}$/i
const RFC3339_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
const MEDIA_REF_KEYS = ['asset_id', 'version_id', 'variant', 'alt'] as const
const ASSET_KEYS = [
  'asset_id',
  'version_id',
  'variant',
  'media_type',
  'width',
  'height',
  'byte_size',
  'sha256',
  'url',
] as const
const PUBLIC_RASTER_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
const VARIANT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/
const PRODUCT_ID_RE = /^[A-Za-z0-9._:-]+$/
const SLUG_RE = /^[a-z0-9_]+$/
const MAX_IMAGE_DIMENSION = 16_384
const MAX_ASSET_BYTES = 20 * 1024 * 1024
const MAX_PRODUCTS = 5_000
const MAX_GALLERY = 32

const ENVELOPE_KEYS = [
  'release_id',
  'org_id',
  'site_key',
  'environment',
  'release_number',
  'renderer_contract',
  'manifest_checksum',
  'entries',
  'assets',
  'created_at',
] as const

const ENTRY_KEYS = [
  'content_type',
  'entry_key',
  'schema_version',
  'revision_id',
  'payload_checksum',
  'payload',
] as const

export type CatalogReleaseEntry =
  | {
      content_type: 'catalog.taxonomy'
      entry_key: 'catalog:taxonomy'
      schema_version: 1
      revision_id: string
      payload_checksum: string
      payload: { categories: unknown[] }
    }
  | {
      content_type: 'product'
      entry_key: `product:${string}`
      schema_version: 1
      revision_id: string
      payload_checksum: string
      payload: Record<string, unknown>
    }

export type CatalogReleaseEnvelope = {
  release_id: string
  org_id: 'wcb'
  site_key: 'worldcashbox'
  environment: 'production'
  release_number: number
  renderer_contract: 'worldcashbox-catalog@1'
  manifest_checksum: string
  entries: [Extract<CatalogReleaseEntry, { content_type: 'catalog.taxonomy' }>, ...CatalogReleaseEntry[]]
  assets: AssetDescriptor[]
  created_at: string
}

function exactKeys(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).sort().join(',') === [...keys].sort().join(',')
  )
}

function boundedText(value: unknown, max: number): boolean {
  return typeof value === 'string' && value.length > 0 && value.length <= max
}

function isChecksum(value: unknown): value is string {
  return typeof value === 'string' && CHECKSUM_RE.test(value) && HEX_RE.test(value.slice(7))
}

function mediaKey(value: Pick<MediaRef, 'asset_id' | 'version_id' | 'variant'>): string {
  return `${value.asset_id}\0${value.version_id}\0${value.variant}`
}

function validateMediaRef(value: unknown): asserts value is MediaRef {
  if (
    !exactKeys(value, MEDIA_REF_KEYS) ||
    !ID_RE.test(String(value.asset_id)) ||
    !ID_RE.test(String(value.version_id)) ||
    typeof value.variant !== 'string' ||
    !VARIANT_RE.test(value.variant) ||
    !boundedText(value.alt, 240)
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
}

function validateAssetDescriptor(value: unknown): AssetDescriptor {
  if (
    !exactKeys(value, ASSET_KEYS) ||
    !ID_RE.test(String(value.asset_id)) ||
    !ID_RE.test(String(value.version_id)) ||
    typeof value.variant !== 'string' ||
    !VARIANT_RE.test(value.variant) ||
    typeof value.media_type !== 'string' ||
    !PUBLIC_RASTER_TYPES.has(value.media_type) ||
    !Number.isInteger(value.width) ||
    (value.width as number) < 1 ||
    (value.width as number) > MAX_IMAGE_DIMENSION ||
    !Number.isInteger(value.height) ||
    (value.height as number) < 1 ||
    (value.height as number) > MAX_IMAGE_DIMENSION ||
    !Number.isInteger(value.byte_size) ||
    (value.byte_size as number) < 1 ||
    (value.byte_size as number) > MAX_ASSET_BYTES ||
    typeof value.sha256 !== 'string' ||
    !HEX_RE.test(value.sha256)
  ) {
    throw new ReleaseRejected(422, 'invalid_asset')
  }
  try {
    const url = new URL(String(value.url))
    if (
      url.protocol !== 'https:' ||
      url.username !== '' ||
      url.password !== '' ||
      url.hostname === ''
    ) {
      throw new Error('not a public HTTPS URL')
    }
  } catch {
    throw new ReleaseRejected(422, 'invalid_asset')
  }
  return value as AssetDescriptor
}

function validateEntryChecksum(entry: Record<string, unknown>): void {
  if (!isChecksum(entry.payload_checksum) || checksum(entry.payload) !== entry.payload_checksum) {
    throw new ReleaseRejected(422, 'checksum_mismatch')
  }
}

function validateSubcategory(value: unknown): void {
  if (
    !exactKeys(value, ['id', 'name', 'order']) ||
    typeof value.id !== 'string' ||
    !SLUG_RE.test(value.id) ||
    !boundedText(value.name, 160) ||
    !Number.isInteger(value.order) ||
    (value.order as number) < 0
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
}

function validateCategory(value: unknown): void {
  if (
    !exactKeys(value, ['id', 'name', 'icon', 'order', 'subcategories']) ||
    typeof value.id !== 'string' ||
    !SLUG_RE.test(value.id) ||
    !boundedText(value.name, 160) ||
    !boundedText(value.icon, 32) ||
    !Number.isInteger(value.order) ||
    (value.order as number) < 0 ||
    !Array.isArray(value.subcategories) ||
    value.subcategories.length > 200
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  const subIds = new Set<string>()
  for (const sub of value.subcategories) {
    validateSubcategory(sub)
    const id = (sub as { id: string }).id
    if (subIds.has(id)) throw new ReleaseRejected(422, 'invalid_payload')
    subIds.add(id)
  }
}

function validateTaxonomyPayload(payload: unknown): MediaRef[] {
  if ((!exactKeys(payload, ['categories']) && !exactKeys(payload, ['categories', 'showcase'])) ||
      !Array.isArray(payload.categories)) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if ('showcase' in payload) {
    const shelf = payload.showcase
    const validList = (value: unknown, limit: number) =>
      Array.isArray(value) && value.length <= limit && new Set(value).size === value.length &&
      value.every(id => typeof id === 'string' && id.length <= 128 && PRODUCT_ID_RE.test(id))
    if (!exactKeys(shelf, ['home', 'categories']) || !validList(shelf.home, 8) ||
        !shelf.categories || typeof shelf.categories !== 'object' || Array.isArray(shelf.categories) ||
        Object.keys(shelf.categories).length > 50 ||
        Object.entries(shelf.categories).some(([id, ids]) =>
          !/^[a-z0-9_]{1,64}$/.test(id) || !validList(ids, 30))) {
      throw new ReleaseRejected(422, 'invalid_payload')
    }
  }
  if (payload.categories.length < 1 || payload.categories.length > 50) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  const ids = new Set<string>()
  for (const category of payload.categories) {
    validateCategory(category)
    const id = (category as { id: string }).id
    if (ids.has(id)) throw new ReleaseRejected(422, 'invalid_payload')
    ids.add(id)
  }
  return []
}

function optionalString(value: unknown, max: number): boolean {
  return value === undefined || boundedText(value, max)
}

function optionalSlug(value: unknown): boolean {
  return value === undefined || (typeof value === 'string' && SLUG_RE.test(value))
}

function validateProductPayload(payload: unknown, expectedId: string): MediaRef[] {
  if (
    payload === null ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    (payload as { id?: unknown }).id !== expectedId ||
    typeof (payload as { id: unknown }).id !== 'string' ||
    !PRODUCT_ID_RE.test(expectedId) ||
    expectedId.length > 128 ||
    !boundedText((payload as { name?: unknown }).name, 300) ||
    typeof (payload as { category?: unknown }).category !== 'string' ||
    !SLUG_RE.test((payload as { category: string }).category) ||
    !optionalSlug((payload as { subcategory?: unknown }).subcategory) ||
    !boundedText((payload as { description?: unknown }).description, 20_000) ||
    !Array.isArray((payload as { features?: unknown }).features) ||
    ((payload as { features: unknown[] }).features.length > 64) ||
    (payload as { features: unknown[] }).features.some((f) => !boundedText(f, 500)) ||
    !Array.isArray((payload as { gallery?: unknown }).gallery) ||
    ((payload as { gallery: unknown[] }).gallery.length > MAX_GALLERY)
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }

  const record = payload as Record<string, unknown>
  const allowed = new Set([
    'id',
    'name',
    'category',
    'subcategory',
    'price',
    'image',
    'images',
    'description',
    'features',
    'specifications',
    'variantGroupId',
    'variantLabel',
    'isVariantDefault',
    'sbisId',
    'sbisPriceListId',
    'priceUpdatedAt',
    'sales',
    'stock',
    'inStock',
    'stockUpdatedAt',
    'sbisWarehouseId',
    'createdAt',
    'gallery',
  ])
  if (Object.keys(record).some((key) => !allowed.has(key))) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (record.price !== undefined && (typeof record.price !== 'number' || record.price < 0)) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (record.sales !== undefined) {
    const sales = record.sales as Record<string, unknown>
    if (!sales || typeof sales !== 'object' || Array.isArray(sales) ||
        Object.keys(sales).some(k => !['leadTime', 'showQuantity', 'backorder'].includes(k)) ||
        (sales.leadTime !== undefined && (typeof sales.leadTime !== 'string' || sales.leadTime.length > 80)) ||
        (sales.showQuantity !== undefined && typeof sales.showQuantity !== 'boolean') ||
        (sales.backorder !== undefined && typeof sales.backorder !== 'boolean')) {
      throw new ReleaseRejected(422, 'invalid_payload')
    }
  }
  if (record.stock !== undefined && (typeof record.stock !== 'number' || record.stock < 0)) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (record.inStock !== undefined && typeof record.inStock !== 'boolean') {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (record.isVariantDefault !== undefined && typeof record.isVariantDefault !== 'boolean') {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (!optionalString(record.image, 1024) || !optionalString(record.variantGroupId, 128)) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (!optionalString(record.variantLabel, 120) || !optionalString(record.sbisWarehouseId, 128)) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (
    record.sbisId !== undefined &&
    !(
      (typeof record.sbisId === 'string' && record.sbisId.length > 0 && record.sbisId.length <= 128) ||
      (typeof record.sbisId === 'number' && Number.isInteger(record.sbisId) && record.sbisId >= 1)
    )
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (
    record.images !== undefined &&
    (!Array.isArray(record.images) ||
      record.images.length > 32 ||
      record.images.some((item) => !boundedText(item, 1024)))
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }

  const refs: MediaRef[] = []
  for (const item of record.gallery as unknown[]) {
    validateMediaRef(item)
    refs.push(item as MediaRef)
  }
  return refs
}

function validateCatalogEntries(value: Record<string, unknown>): void {
  if (!Array.isArray(value.entries) || value.entries.length < 1 || !Array.isArray(value.assets)) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (value.entries.length - 1 > MAX_PRODUCTS) {
    throw new ReleaseRejected(422, 'snapshot_too_large')
  }

  const refs: MediaRef[] = []
  const revisionIds = new Set<string>()
  const productKeys = new Set<string>()

  for (let index = 0; index < value.entries.length; index += 1) {
    const entry = value.entries[index]
    if (!exactKeys(entry, ENTRY_KEYS) || !ID_RE.test(String(entry.revision_id))) {
      throw new ReleaseRejected(422, 'invalid_snapshot')
    }
    if (revisionIds.has(entry.revision_id as string)) {
      throw new ReleaseRejected(422, 'invalid_snapshot')
    }
    revisionIds.add(entry.revision_id as string)

    if (index === 0) {
      if (
        entry.content_type !== 'catalog.taxonomy' ||
        entry.entry_key !== 'catalog:taxonomy' ||
        entry.schema_version !== 1
      ) {
        throw new ReleaseRejected(422, 'wrong_audience_or_contract')
      }
      refs.push(...validateTaxonomyPayload(entry.payload))
    } else {
      if (
        entry.content_type !== 'product' ||
        entry.schema_version !== 1 ||
        typeof entry.entry_key !== 'string' ||
        !/^product:[A-Za-z0-9._:-]+$/.test(entry.entry_key)
      ) {
        throw new ReleaseRejected(422, 'wrong_audience_or_contract')
      }
      if (productKeys.has(entry.entry_key)) {
        throw new ReleaseRejected(422, 'invalid_snapshot')
      }
      productKeys.add(entry.entry_key)
      const productId = entry.entry_key.slice('product:'.length)
      refs.push(...validateProductPayload(entry.payload, productId))
    }
    validateEntryChecksum(entry)
  }

  const descriptors = new Map<string, AssetDescriptor>()
  for (const rawAsset of value.assets) {
    const asset = validateAssetDescriptor(rawAsset)
    const key = mediaKey(asset)
    if (descriptors.has(key)) {
      throw new ReleaseRejected(422, 'duplicate_asset')
    }
    descriptors.set(key, asset)
  }
  const referencedKeys = new Set(refs.map(mediaKey))
  if (
    Array.from(referencedKeys).some((key) => !descriptors.has(key)) ||
    Array.from(descriptors.keys()).some((key) => !referencedKeys.has(key))
  ) {
    throw new ReleaseRejected(422, 'unresolved_asset')
  }
}

export function validateCatalogReleaseEnvelope(value: unknown): CatalogReleaseEnvelope {
  if (!exactKeys(value, ENVELOPE_KEYS)) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (
    !ID_RE.test(String(value.release_id)) ||
    value.org_id !== 'wcb' ||
    value.site_key !== 'worldcashbox' ||
    value.environment !== 'production' ||
    value.renderer_contract !== 'worldcashbox-catalog@1'
  ) {
    throw new ReleaseRejected(422, 'wrong_audience_or_contract')
  }
  if (
    typeof value.release_number !== 'number' ||
    !Number.isInteger(value.release_number) ||
    value.release_number < 1
  ) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (typeof value.created_at !== 'string' || !RFC3339_RE.test(value.created_at)) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (Number.isNaN(Date.parse(value.created_at))) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }

  validateCatalogEntries(value)

  const { manifest_checksum: declared, ...withoutManifest } = value
  if (!isChecksum(declared) || checksum(withoutManifest) !== declared) {
    throw new ReleaseRejected(422, 'checksum_mismatch')
  }

  return value as CatalogReleaseEnvelope
}
