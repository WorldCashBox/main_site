import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Clock } from 'lucide-react'
import ArticleTag from '@/components/blog/ArticleTag'
import { FOCUS_RING } from '@/components/blog/BlogBreadcrumbs'
import { coverFocusStyle, type Article } from '@/lib/articles'
import { estimateReadMinutes, formatArticleDate } from '@/lib/blog-utils'

type BlogArticleCardProps = {
  article: Article
}

export default function BlogArticleCard({ article }: BlogArticleCardProps) {
  const readMinutes = estimateReadMinutes(article.sections)
  const tags = article.keywords.slice(0, 3)
  const href = `/blog/${article.slug}`
  const cover = article.coverImage
  const focusCss = coverFocusStyle(cover)

  return (
    <article className="group relative flex flex-col h-full bg-white rounded-2xl border border-gray-100 shadow-lg hover:shadow-xl hover:border-primary-200 transition-all overflow-hidden">
      {cover?.src ? (
        <Link href={href} className="relative block aspect-[16/9] bg-gray-100 overflow-hidden" tabIndex={-1} aria-hidden>
          <Image
            src={cover.src}
            alt={cover.alt || article.title}
            fill
            className={`object-cover transition-transform duration-300 ${focusCss?.transform ? '' : 'group-hover:scale-[1.03]'}`}
            style={focusCss}
            sizes="(max-width: 768px) 100vw, 33vw"
          />
        </Link>
      ) : (
        <div className="h-1.5 bg-gradient-to-r from-primary-500 to-primary-600 opacity-80 group-hover:opacity-100 transition-opacity motion-reduce:transition-none" />
      )}
      <Link
        href={href}
        className={`flex flex-col flex-1 p-6 outline-none ${FOCUS_RING} rounded-b-2xl`}
        aria-label={`Читать статью: ${article.title}`}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500 mb-3">
          <time dateTime={article.publishedAt}>{formatArticleDate(article.publishedAt)}</time>
          <span className="text-gray-300" aria-hidden>
            ·
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" aria-hidden />
            {readMinutes} мин
          </span>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-3 leading-snug group-hover:text-primary-700 transition-colors">
          {article.title}
        </h2>
        <p className="text-gray-600 text-sm mb-4 line-clamp-3 flex-1">{article.description}</p>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4 pointer-events-none">
            {tags.map((tag) => (
              <ArticleTag key={tag} label={tag} href={null} />
            ))}
          </div>
        )}
        <span className="inline-flex items-center gap-1.5 text-sm text-primary-600 font-semibold group-hover:text-primary-700 mt-auto motion-reduce:transform-none">
          Читать статью
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none" />
        </span>
      </Link>
    </article>
  )
}
