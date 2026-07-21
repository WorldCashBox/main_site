import type { FaqItem } from '@/lib/seo/jsonld'

export interface ArticleCoverImage {
  src: string
  alt?: string
}

export interface ArticleSection {
  type: 'p' | 'h2' | 'h3' | 'ul' | 'image'
  content?: string | string[]
  src?: string
  alt?: string
  caption?: string
}

export interface Article {
  slug: string
  title: string
  description: string
  publishedAt: string
  updatedAt: string
  keywords: string[]
  sections: ArticleSection[]
  faq?: FaqItem[]
  coverImage?: ArticleCoverImage
}
