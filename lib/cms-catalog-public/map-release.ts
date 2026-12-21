import type { Product } from '../../data/products.ts'
import type { Category, CategorySubcategory } from '../categories-types.ts'
import { sortCategories } from '../categories-types.ts'
import { ReleaseRejected } from '../cms-release/errors.ts'
import type { AssetDescriptor, MediaRef } from '../cms-release/validate.ts'
import type { CatalogReleaseEnvelope } from '../cms-catalog-release/validate.ts'
import { resolvePublicImageUrl } from '../cms-public/placeholders.ts'
import type { CmsCatalogPublicModel } from './model.ts'

function mediaKey(ref: Pick<MediaRef, 'asset_id' | 'version_id' | 'variant'>): string {
  return `${ref.asset_id}\0${ref.version_id}\0${ref.variant}`
}

function assetIndex(assets: AssetDescriptor[]): Map<string, AssetDescriptor> {
  const map = new Map<string, AssetDescriptor>()
  for (const asset of assets) {
    map.set(mediaKey(asset), asset)
  }
  return map
}

function requireAsset(
  index: Map<string, AssetDescriptor>,
  ref: MediaRef,
): AssetDescriptor {
  const asset = index.get(mediaKey(ref))
  if (!asset) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
  return asset
}

function mapTaxonomy(payload: Record<string, unknown>): Category[] {
  const raw = payload.categories
  if (!Array.isArray(raw)) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
  const categories: Category[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new ReleaseRejected(503, 'deployment_corrupt')
    }
    const row = item as Record<string, unknown>
    const subsRaw = Array.isArray(row.subcategories) ? row.subcategories : []
    const subcategories: CategorySubcategory[] = []
    for (const sub of subsRaw) {
      if (!sub || typeof sub !== 'object' || Array.isArray(sub)) {
        throw new ReleaseRejected(503, 'deployment_corrupt')
      }
      const s = sub as Record<string, unknown>
      subcategories.push({
        id: String(s.id),
        name: String(s.name),
        order: Number(s.order) || 0,
      })
    }
    categories.push({
      id: String(row.id),
      name: String(row.name),
      icon: String(row.icon ?? ''),
      order: Number(row.order) || 0,
      subcategories,
    })
  }
  return sortCategories(categories)
}

function mapGallery(
  payload: Record<string, unknown>,
  index: Map<string, AssetDescriptor>,
): { image?: string; images?: string[] } {
  const gallery = Array.isArray(payload.gallery) ? payload.gallery : []
  const urls: string[] = []
  for (const item of gallery) {
    if (!item || typeof item !== 'object') continue
    const ref = item as MediaRef
    const asset = requireAsset(index, ref)
    const url = resolvePublicImageUrl(asset)
    if (url) urls.push(url)
  }
  if (urls.length === 0) {
    // Prefer empty gallery over legacy path fields for public cutover.
    return {}
  }
  return {
    image: urls[0],
    images: urls,
  }
}

function mapProduct(
  payload: Record<string, unknown>,
  index: Map<string, AssetDescriptor>,
): Product {
  const media = mapGallery(payload, index)
  const product: Product = {
    id: String(payload.id),
    name: String(payload.name),
    category: String(payload.category),
    description: String(payload.description),
    features: Array.isArray(payload.features)
      ? payload.features.map((item) => String(item))
      : [],
  }
  if (typeof payload.subcategory === 'string' && payload.subcategory) {
    product.subcategory = payload.subcategory
  }
  if (typeof payload.price === 'number') product.price = payload.price
  if (payload.specifications && typeof payload.specifications === 'object') {
    const specs: Record<string, string> = {}
    for (const [key, value] of Object.entries(
      payload.specifications as Record<string, unknown>,
    )) {
      specs[key] = String(value)
    }
    product.specifications = specs
  }
  if (typeof payload.variantGroupId === 'string') {
    product.variantGroupId = payload.variantGroupId
  }
  if (typeof payload.variantLabel === 'string') {
    product.variantLabel = payload.variantLabel
  }
  if (typeof payload.isVariantDefault === 'boolean') {
    product.isVariantDefault = payload.isVariantDefault
  }
  if (payload.sbisId !== undefined) {
    product.sbisId = payload.sbisId as string | number
  }
  if (typeof payload.sbisPriceListId === 'number') {
    product.sbisPriceListId = payload.sbisPriceListId
  }
  if (typeof payload.priceUpdatedAt === 'string') {
    product.priceUpdatedAt = payload.priceUpdatedAt
  }
  if (payload.sales) product.sales = payload.sales as Product['sales']
  if (typeof payload.stock === 'number') product.stock = payload.stock
  if (typeof payload.inStock === 'boolean') product.inStock = payload.inStock
  if (typeof payload.stockUpdatedAt === 'string') {
    product.stockUpdatedAt = payload.stockUpdatedAt
  }
  if (typeof payload.sbisWarehouseId === 'string') {
    product.sbisWarehouseId = payload.sbisWarehouseId
  }
  if (typeof payload.createdAt === 'string') {
    product.createdAt = payload.createdAt
  }
  if (media.image) product.image = media.image
  if (media.images) product.images = media.images
  return product
}

export function mapCatalogReleaseToPublicModel(
  envelope: CatalogReleaseEnvelope,
): CmsCatalogPublicModel {
  if (envelope.renderer_contract !== 'worldcashbox-catalog@1') {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
  const [taxonomy, ...rest] = envelope.entries
  if (
    !taxonomy ||
    taxonomy.content_type !== 'catalog.taxonomy' ||
    taxonomy.schema_version !== 1 ||
    taxonomy.entry_key !== 'catalog:taxonomy'
  ) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }

  const index = assetIndex(envelope.assets)
  const categories = mapTaxonomy(taxonomy.payload as Record<string, unknown>)
  const showcase = (taxonomy.payload as {
    showcase?: { home: string[]; categories: Record<string, string[]> }
  }).showcase
  const products = rest
    .filter((entry) => entry.content_type === 'product')
    .map((entry) => mapProduct(entry.payload as Record<string, unknown>, index))

  if (showcase) {
    for (const product of products) {
      const home = showcase.home.indexOf(product.id)
      const list = showcase.categories[product.category]
      const category = Array.isArray(list) ? list.indexOf(product.id) : -1
      if (home >= 0) product.homeRank = home
      if (category >= 0) product.categoryRank = category
    }
  }

  return {
    release_id: envelope.release_id,
    manifest_checksum: envelope.manifest_checksum,
    release_number: envelope.release_number,
    products,
    categories,
  }
}
