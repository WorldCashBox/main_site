import type { Metadata } from 'next'
import Link from 'next/link'
import { Clock } from 'lucide-react'
import { notFound } from 'next/navigation'
import BlogArticleCard from '@/components/blog/BlogArticleCard'
import ArticleContent from '@/components/seo/ArticleContent'
import FaqSection from '@/components/seo/FaqSection'
import JsonLd from '@/components/seo/JsonLd'
import { getArticleBySlugServer, getArticlesServer } from '@/lib/articles-server'
import { estimateReadMinutes, formatArticleDate, getRelatedArticles } from '@/lib/blog-utils'
import { buildArticleJsonLd, buildFaqJsonLd } from '@/lib/seo/jsonld'
import { buildPageMetadata } from '@/lib/seo/metadata'

export const dynamic = 'force-dynamic'

type BlogArticlePageProps = {
  params: { slug: string }
}

export async function generateMetadata({ params }: BlogArticlePageProps): Promise<Metadata> {
  const article = await getArticleBySlugServer(params.slug)
  if (!article) {
    return { title: 'Статья не найдена', robots: { index: false, follow: false } }
  }
  return buildPageMetadata({
    title: article.title,
    description: article.description,
    path: `/blog/${article.slug}`,
  })
}

export default async function BlogArticlePage({ params }: BlogArticlePageProps) {
  const [article, allArticles] = await Promise.all([
    getArticleBySlugServer(params.slug),
    getArticlesServer(),
  ])

  if (!article) {
    notFound()
  }

  const related = getRelatedArticles(allArticles, article.slug, 3)
  const readMinutes = estimateReadMinutes(article.sections)

  return (
    <>
      <JsonLd data={buildArticleJsonLd(article)} />
      {article.faq && article.faq.length > 0 && <JsonLd data={buildFaqJsonLd(article.faq)} />}

      <article className="min-h-screen pt-20 pb-20 bg-gradient-to-br from-white via-primary-50/30 to-primary-100/30">
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <nav className="text-sm text-gray-500 mb-6">
            <Link href="/" className="hover:text-primary-600">
              Главная
            </Link>
            <span className="mx-2">/</span>
            <Link href="/blog" className="hover:text-primary-600">
              Полезные материалы
            </Link>
            <span className="mx-2">/</span>
            <span className="text-gray-900">{article.title}</span>
          </nav>

          <header className="mb-10">
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-2">
              <time dateTime={article.publishedAt}>{formatArticleDate(article.publishedAt)}</time>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden />
                {readMinutes} мин чтения
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mt-2 mb-4">
              {article.title}
            </h1>
            <p className="text-xl text-gray-600">{article.description}</p>
            {article.keywords.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-5">
                {article.keywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="text-xs font-medium px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 border border-primary-100"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            )}
          </header>

          <ArticleContent sections={article.sections} />

          {article.faq && article.faq.length > 0 && (
            <FaqSection items={article.faq} className="mt-8 !bg-transparent !border-0 !py-8" />
          )}

          {related.length > 0 && (
            <section className="mt-14 pt-10 border-t border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Читайте также</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {related.map((item) => (
                  <BlogArticleCard key={item.slug} article={item} variant="grid" />
                ))}
              </div>
            </section>
          )}

          <div className="mt-12 p-6 bg-primary-50 rounded-2xl border border-primary-100">
            <p className="text-gray-700 mb-4">
              Нужна помощь с подбором оборудования? Специалисты WorldCashbox проконсультируют
              бесплатно.
            </p>
            <Link
              href="/contacts"
              className="inline-block bg-primary-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-primary-700 transition"
            >
              Связаться с нами
            </Link>
          </div>
        </div>
      </article>
    </>
  )
}
