import type { HeroCopy } from '../cms-hero.ts'

export type PublicHeroMedia = {
  src: string
  alt: string
}

export type PublicHeroModel = HeroCopy & {
  media: {
    left: PublicHeroMedia
    right: PublicHeroMedia
  }
}

export type PublicPromotion = {
  id: number
  title: string
  description: string
  date: string
  validUntil: string
  badge: string
  image: string
  productName: string
  order: number
}

export type CmsPublicModel = {
  release_id: string
  manifest_checksum: string
  release_number: number
  hero: PublicHeroModel
  promotions: PublicPromotion[]
}

export type PublicRenderStatus = 'legacy' | 'cms' | 'legacy_fallback'

export type PublicRenderSource =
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
      model: CmsPublicModel
      reason?: undefined
    }
