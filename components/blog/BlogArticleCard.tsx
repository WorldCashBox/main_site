import Link from 'next/link'
import { ArrowRight, Clock } from 'lucide-react'
import type { Article } from '@/lib/articles'
import { estimateReadMinutes, formatArticleDate } from '@/lib/blog-utils'

type BlogArticleCardProps = {
  article: Article
  variant?: 'list' | 'grid'
}

export default function BlogArticleCard({ article, variant = 'grid' }: BlogArticleCardProps) {
  const readMinutes = estimateReadMinutes(article.sections)
  const tags = article.keywords.slice(0, 3)

  if (variant === 'list') {
    return (
      <article className="group bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:border-primary-200 hover:shadow-xl transition-all">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-3">
              <time dateTime={article.publishedAt}>{formatArticleDate(article.publishedAt)}</time>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden />
                {readMinutes} мин
              </span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              <Link
                href={`/blog/${article.slug}`}
                className="hover:text-primary-600 transition group-hover:text-primary-700"
              >
                {article.title}
              </Link>
            </h2>
            <p className="text-gray-600 mb-4 line-clamp-2">{article.description}</p>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs font-medium px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 border border-primary-100"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
          <Link
            href={`/blog/${article.slug}`}
            className="inline-flex items-center gap-2 text-primary-600 font-semibold hover:text-primary-700 shrink-0"
          >
            Читать
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </article>
    )
  }

  return (
    <article className="group flex flex-col h-full bg-white rounded-2xl border border-gray-100 shadow-lg hover:shadow-xl hover:border-primary-200 transition-all overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-primary-500 to-primary-600 opacity-80 group-hover:opacity-100 transition-opacity" />
      <div className="flex flex-col flex-1 p-6">
        <div className="flex items-center gap-3 text-sm text-gray-500 mb-3">
          <time dateTime={article.publishedAt}>{formatArticleDate(article.publishedAt)}</time>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" aria-hidden />
            {readMinutes} мин
          </span>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-3 leading-snug">
          <Link href={`/blog/${article.slug}`} className="hover:text-primary-600 transition">
            {article.title}
          </Link>
        </h2>
        <p className="text-gray-600 text-sm mb-4 line-clamp-3 flex-1">{article.description}</p>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {tags.map((tag) => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        <Link
          href={`/blog/${article.slug}`}
          className="inline-flex items-center gap-1.5 text-sm text-primary-600 font-semibold hover:text-primary-700 mt-auto"
        >
          Читать статью
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </article>
  )
}
