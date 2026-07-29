import Link from 'next/link'
import { ArrowRight, BookOpen } from 'lucide-react'
import BlogArticleCard from '@/components/blog/BlogArticleCard'
import { FOCUS_RING } from '@/components/blog/BlogBreadcrumbs'
import { getArticlesServer } from '@/lib/articles-server'

export default async function BlogPreview() {
  const articles = (await getArticlesServer()).slice(0, 3)
  if (articles.length === 0) return null

  return (
    <section className="py-10 md:py-20 bg-white relative overflow-hidden">
      <div className="absolute top-0 right-0 w-72 h-72 bg-primary-100 rounded-full blur-3xl opacity-40 -translate-y-1/2 translate-x-1/3" />
      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <div>
            <div className="inline-flex items-center gap-2 text-primary-700 font-semibold text-sm mb-3">
              <BookOpen className="w-4 h-4" aria-hidden />
              Экспертный блог
            </div>
            <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900">
              <span className="bg-gradient-to-r from-primary-600 to-primary-500 bg-clip-text text-transparent">
                Блог
              </span>{' '}
              WorldCashbox
            </h2>
            <p className="text-gray-600 mt-3 max-w-xl">
              Статьи о кассах, маркировке, ОФД и автоматизации — от специалистов WorldCashbox
            </p>
          </div>
          <Link
            href="/blog"
            className={`inline-flex items-center gap-2 bg-primary-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-primary-700 transition shrink-0 ${FOCUS_RING}`}
          >
            Все статьи
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {articles.map((article) => (
            <BlogArticleCard key={article.slug} article={article} />
          ))}
        </div>
      </div>
    </section>
  )
}
