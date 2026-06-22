import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ArticleContent from '@/components/seo/ArticleContent'
import FaqSection from '@/components/seo/FaqSection'
import JsonLd from '@/components/seo/JsonLd'
import { getArticleBySlugServer } from '@/lib/articles-server'
import { buildArticleJsonLd, buildFaqJsonLd } from '@/lib/seo/jsonld'
import { buildPageMetadata } from '@/lib/seo/metadata'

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
  const article = await getArticleBySlugServer(params.slug)

  if (!article) {
    notFound()
  }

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
            <time dateTime={article.publishedAt} className="text-sm text-gray-500">
              {new Date(article.publishedAt).toLocaleDateString('ru-RU', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </time>
            <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mt-2 mb-4">
              {article.title}
            </h1>
            <p className="text-xl text-gray-600">{article.description}</p>
          </header>

          <ArticleContent sections={article.sections} />

          {article.faq && article.faq.length > 0 && (
            <FaqSection items={article.faq} className="mt-8 !bg-transparent !border-0 !py-8" />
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
