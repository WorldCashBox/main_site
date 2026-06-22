import type { FaqItem } from '@/lib/seo/jsonld'

export interface ArticleSection {
  type: 'p' | 'h2' | 'h3' | 'ul'
  content: string | string[]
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
}
