import type { Article, ArticleSection } from '@/lib/articles'

export function estimateReadMinutes(sections: ArticleSection[]): number {
  const text = sections
    .map((section) => {
      if (Array.isArray(section.content)) return section.content.join(' ')
      return section.content
    })
    .join(' ')
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 200))
}

export function formatArticleDate(date: string): string {
  return new Date(date).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function getRelatedArticles(articles: Article[], currentSlug: string, limit = 3): Article[] {
  return articles.filter((article) => article.slug !== currentSlug).slice(0, limit)
}
