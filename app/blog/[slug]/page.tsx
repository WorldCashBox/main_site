import type { Metadata } from 'next'
import Link from 'next/link'
import { Clock } from 'lucide-react'
import { notFound } from 'next/navigation'
import ArticleTag from '@/components/blog/ArticleTag'
import BlogArticleCard from '@/components/blog/BlogArticleCard'
import BlogBreadcrumbs, { FOCUS_RING } from '@/components/blog/BlogBreadcrumbs'
import ArticleContent from '@/components/seo/ArticleContent'
import FaqSection from '@/components/seo/FaqSection'
import JsonLd from '@/components/seo/JsonLd'
import { getArticleBySlugServer, getArticlesServer } from '@/lib/articles-server'
import { coverObjectPosition } from '@/lib/articles'
import { estimateReadMinutes, formatArticleDate, getRelatedArticles, getTocItems } from '@/lib/blog-utils'
import ArticleToc from '@/components/blog/ArticleToc'
import { buildArticleJsonLd, buildFaqJsonLd } from '@/lib/seo/jsonld'
import { buildArticleMetadata } from '@/lib/seo/metadata'

export const dynamic = 'force-dynamic'

type BlogArticlePageProps = {
  params: { slug: string }
}

export async function generateMetadata({ params }: BlogArticlePageProps): Promise<Metadata> {
  const article = await getArticleBySlugServer(params.slug)
  if (!article) {
    return { title: 'Статья не найдена', robots: { index: false, follow: false } }
  }
  return buildArticleMetadata(article)
}

export default async function BlogArticlePage({ params }: BlogArticlePageProps) {
  const [article, allArticles] = await Promise.all([
    getArticleBySlugServer(params.slug),
    getArticlesServer(),
  ])

  if (!article) {
    notFound()
  }

  const related = getRelatedArticles(allArticles, article, 3)
  const readMinutes = estimateReadMinutes(article.sections)
  const tocItems = getTocItems(article.sections)

  return (
    <>
      <JsonLd data={buildArticleJsonLd(article)} />
      {article.faq && article.faq.length > 0 && <JsonLd data={buildFaqJsonLd(article.faq)} />}

      <div className="min-h-screen pt-20 pb-20 bg-gradient-to-br from-white via-primary-50/30 to-primary-100/30">
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <BlogBreadcrumbs
            items={[
              { label: 'Главная', href: '/' },
              { label: 'Блог', href: '/blog' },
              { label: article.title },
            ]}
          />

          <article>
            <header className="mb-10">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500 mb-2">
                <time dateTime={article.publishedAt}>{formatArticleDate(article.publishedAt)}</time>
                <span className="text-gray-300" aria-hidden>
                  ·
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" aria-hidden />
                  {readMinutes} мин чтения
                </span>
              </div>
              <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mt-2 mb-4">
                {article.title}
              </h1>
              <p className="text-xl text-gray-600">{article.description}</p>
              {article.coverImage?.src && (
                <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-2xl bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={article.coverImage.src}
                    alt={article.coverImage.alt || article.title}
                    className="h-full w-full object-cover"
                    style={{ objectPosition: coverObjectPosition(article.coverImage) }}
                  />
                </div>
              )}
              {article.keywords.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-5">
                  {article.keywords.map((keyword) => (
                    <ArticleTag key={keyword} label={keyword} />
                  ))}
                </div>
              )}
            </header>

            <ArticleToc items={tocItems} />
            <ArticleContent sections={article.sections} />

            {article.faq && article.faq.length > 0 && (
              <FaqSection items={article.faq} className="mt-8 !bg-transparent !border-0 !py-8" />
            )}
          </article>

          {related.length > 0 && (
            <section className="mt-14 pt-10 border-t border-gray-200" aria-labelledby="related-heading">
              <h2 id="related-heading" className="text-2xl font-bold text-gray-900 mb-6">
                Читайте также
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {related.map((item) => (
                  <BlogArticleCard key={item.slug} article={item} />
                ))}
              </div>
            </section>
          )}

          <aside className="mt-12 p-6 bg-primary-50 rounded-2xl border border-primary-100">
            <p className="text-gray-700 mb-4">
              Нужна помощь с подбором оборудования? Специалисты WorldCashbox проконсультируют
              бесплатно.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/oborudovaniekatalog"
                className={`inline-block bg-white text-primary-700 border border-primary-200 px-6 py-3 rounded-xl font-semibold hover:bg-primary-50 transition ${FOCUS_RING}`}
              >
                Смотреть каталог
              </Link>
              <Link
                href="/contacts"
                className={`inline-block bg-primary-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-primary-700 transition ${FOCUS_RING}`}
              >
                Связаться с нами
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </>
  )
}
