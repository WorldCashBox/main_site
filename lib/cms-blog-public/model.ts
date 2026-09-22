import type { Article } from '../articles.ts'

export type CmsBlogPublicModel = {
  release_id: string
  manifest_checksum: string
  release_number: number
  articles: Article[]
}

export type BlogPublicRenderStatus = 'legacy' | 'cms' | 'legacy_fallback'

export type BlogPublicRenderSource =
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
      model: CmsBlogPublicModel
      reason?: undefined
    }
