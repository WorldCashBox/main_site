import Link from 'next/link'
import { BookOpen, Search } from 'lucide-react'
import BlogArticleCard from '@/components/blog/BlogArticleCard'
import BlogPagination from '@/components/blog/BlogPagination'
import BlogTagFilter from '@/components/blog/BlogTagFilter'
import { FOCUS_RING } from '@/components/blog/BlogBreadcrumbs'
import { getArticlesServer } from '@/lib/articles-server'
import {
  BLOG_PAGE_SIZE,
  buildBlogPageHref,
  filterArticlesByTag,
  getPopularTags,
} from '@/lib/blog-utils'

export const dynamic = 'force-dynamic'

type BlogPageProps = {
  searchParams?: { tag?: string; page?: string }
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const articles = await getArticlesServer()
  const activeTag = searchParams?.tag?.trim()
  const currentPage = Math.max(1, Number.parseInt(searchParams?.page ?? '1', 10) || 1)

  const filtered = activeTag ? filterArticlesByTag(articles, activeTag) : articles
  const totalPages = Math.max(1, Math.ceil(filtered.length / BLOG_PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice(
    (safePage - 1) * BLOG_PAGE_SIZE,
    safePage * BLOG_PAGE_SIZE
  )
  const popularTags = getPopularTags(articles)

  const countLabel =
    filtered.length === 1
      ? '1 статья'
      : filtered.length < 5
        ? `${filtered.length} статьи`
        : `${filtered.length} статей`

  return (
    <div className="min-h-screen pt-20 pb-20 bg-gradient-to-br from-white via-primary-50/30 to-primary-100/20">
      <section className="container mx-auto px-4 py-12">
        <div className="max-w-5xl mx-auto text-center mb-12">
          <div className="inline-flex items-center gap-2 text-primary-700 font-semibold text-sm mb-4">
            <BookOpen className="w-4 h-4" aria-hidden />
            Экспертные статьи
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4">Блог</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Статьи о кассовом оборудовании, маркировке, ОФД и автоматизации бизнеса — для
            предпринимателей Приморского края
          </p>
        </div>

        {articles.length === 0 ? (
          <div className="max-w-lg mx-auto text-center bg-white rounded-2xl border border-gray-100 shadow-lg p-10">
            <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Search className="w-7 h-7 text-primary-600" aria-hidden />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Скоро появятся статьи</h2>
            <p className="text-gray-600 mb-6">
              Мы готовим статьи о кассах, маркировке и автоматизации. А пока — свяжитесь с нами
              для консультации.
            </p>
            <Link
              href="/contacts"
              className={`inline-block bg-primary-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-primary-700 transition ${FOCUS_RING}`}
            >
              Получить консультацию
            </Link>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto">
            <BlogTagFilter tags={popularTags} activeTag={activeTag} />

            <p className="text-sm text-gray-500 mb-6">{countLabel}</p>

            {paginated.length === 0 ? (
              <div className="text-center bg-white rounded-2xl border border-gray-100 shadow-lg p-10">
                <h2 className="text-xl font-bold text-gray-900 mb-2">Статей по этой теме нет</h2>
                <p className="text-gray-600 mb-6">
                  Попробуйте другую тему или посмотрите все материалы в блоге.
                </p>
                <Link
                  href={buildBlogPageHref(1)}
                  className={`inline-block bg-primary-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-primary-700 transition ${FOCUS_RING}`}
                >
                  Все статьи
                </Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {paginated.map((article) => (
                    <BlogArticleCard key={article.slug} article={article} />
                  ))}
                </div>
                <BlogPagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  activeTag={activeTag}
                />
              </>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
