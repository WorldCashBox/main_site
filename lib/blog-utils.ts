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

export function getRelatedArticles(articles: Article[], current: Article, limit = 3): Article[] {
  const others = articles.filter((article) => article.slug !== current.slug)
  if (others.length === 0) return []

  const currentKeywords = new Set(current.keywords.map((keyword) => keyword.toLowerCase()))

  return [...others]
    .map((article) => {
      const overlap = article.keywords.filter((keyword) =>
        currentKeywords.has(keyword.toLowerCase())
      ).length
      return { article, overlap }
    })
    .sort((a, b) => {
      if (b.overlap !== a.overlap) return b.overlap - a.overlap
      return (
        new Date(b.article.publishedAt).getTime() - new Date(a.article.publishedAt).getTime()
      )
    })
    .slice(0, limit)
    .map(({ article }) => article)
}
