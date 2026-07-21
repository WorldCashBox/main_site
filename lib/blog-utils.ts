import type { Article, ArticleSection } from '@/lib/articles'

export const BLOG_PAGE_SIZE = 12

export function estimateReadMinutes(sections: ArticleSection[]): number {
  const text = sections
    .map((section) => {
      if (section.type === 'image') return section.alt || section.caption || ''
      if (Array.isArray(section.content)) return section.content.join(' ')
      return section.content || ''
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

export function filterArticlesByTag(articles: Article[], tag: string): Article[] {
  const normalized = tag.trim().toLowerCase()
  if (!normalized) return articles
  return articles.filter((article) =>
    article.keywords.some((keyword) => keyword.trim().toLowerCase() === normalized)
  )
}

export function getPopularTags(articles: Article[], limit = 14): string[] {
  const counts = new Map<string, number>()
  for (const article of articles) {
    for (const keyword of article.keywords) {
      const key = keyword.trim()
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'))
    .slice(0, limit)
    .map(([tag]) => tag)
}

export function getTocItems(sections: ArticleSection[]): Array<{ id: string; title: string }> {
  return sections.flatMap((section, index) => {
    if (section.type !== 'h2' || typeof section.content !== 'string') return []
    return [{ id: `section-${index}`, title: section.content }]
  })
}

export function buildBlogTagHref(tag: string): string {
  return `/blog?tag=${encodeURIComponent(tag)}`
}

export function buildBlogPageHref(page: number, tag?: string): string {
  const params = new URLSearchParams()
  if (tag) params.set('tag', tag)
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return query ? `/blog?${query}` : '/blog'
}
