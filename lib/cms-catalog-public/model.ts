import type { Product } from '../../data/products.ts'
import type { Category } from '../categories-types.ts'

export type CmsCatalogPublicModel = {
  release_id: string
  manifest_checksum: string
  release_number: number
  products: Product[]
  categories: Category[]
}

export type CatalogPublicRenderStatus = 'legacy' | 'cms' | 'legacy_fallback'

export type CatalogPublicRenderSource =
  | {
      kind: 'legacy'
      status: 'legacy'
      reason?: undefined
    }
  | {
      kind: 'legacy'
      status: 'legacy_fallback'
      reason: string
    }
  | {
      kind: 'cms'
      status: 'cms'
      model: CmsCatalogPublicModel
      reason?: undefined
    }
