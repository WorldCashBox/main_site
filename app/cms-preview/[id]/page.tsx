import type { Metadata } from 'next'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { Clock } from 'lucide-react'
import HomeContent from '@/components/HomeContent'
import PreviewGate from '@/components/PreviewGate'
import ArticleTag from '@/components/blog/ArticleTag'
import BlogBreadcrumbs, { FOCUS_RING } from '@/components/blog/BlogBreadcrumbs'
import ArticleToc from '@/components/blog/ArticleToc'
import ArticleContent from '@/components/seo/ArticleContent'
import FaqSection from '@/components/seo/FaqSection'
import { readPreview } from '@/lib/cms-preview-receiver'
import { verifyPreviewToken } from '@/lib/cms-preview-token'
import type { HeroCopy } from '@/lib/cms-hero'
import type { PublicHeroModel } from '@/lib/cms-public'
import { mapArticle } from '@/lib/cms-blog-public/map-release'
import { coverFocusStyle } from '@/lib/articles'
import {
  estimateReadMinutes,
  formatArticleDate,
  getTocItems,
} from '@/lib/blog-utils'
import { getProductsServer } from '@/lib/products-server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Предпросмотр — WorldCashbox',
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: null },
}

function toHeroCopy(
  hero: Record<string, unknown>,
  contract: 'worldcashbox@1' | 'worldcashbox@2',
): HeroCopy | PublicHeroModel {
  const copy = hero as unknown as HeroCopy
  if (contract !== 'worldcashbox@2') return copy
  return hero as unknown as PublicHeroModel
}

function PreviewBanner({
  revisionId,
  expiresAt,
}: {
  revisionId: string
  expiresAt: string
}) {
  return (
    <aside
      className="sticky top-0 z-50 bg-lime-200 px-4 py-3 text-center text-sm font-semibold text-gray-950 shadow-sm"
      aria-label="Режим предпросмотра"
    >
      Предпросмотр · ревизия {revisionId.slice(0, 8)} · до{' '}
      <time dateTime={expiresAt}>
        {new Date(expiresAt).toLocaleTimeString('ru-RU', {
          timeZone: 'Asia/Yekaterinburg',
          hour: '2-digit',
          minute: '2-digit',
        })}{' '}
        ЕКБ
      </time>
    </aside>
  )
}

export default async function CmsPreview({ params }: { params: { id: string } }) {
  const token = cookies().get('wcb_cms_preview')?.value || ''
  const secret = process.env.CMS_PREVIEW_DELIVERY_SECRET || ''
  const build = process.env.CMS_PREVIEW_RENDERER_BUILD || ''
  const storeDir = process.env.CMS_PREVIEW_STORE_DIR || ''
  if (!verifyPreviewToken(token, params.id, build, secret)) {
    return <PreviewGate previewId={params.id} />
  }
  if (!storeDir) notFound()
  let snapshot
  try {
    snapshot = await readPreview(params.id, storeDir, build)
  } catch {
    notFound()
  }

  if (snapshot.renderer_contract === 'worldcashbox-blog@1') {
    const article = mapArticle(snapshot.payload.article)
    const readMinutes = estimateReadMinutes(article.sections)
    const tocItems = getTocItems(article.sections)
    return (
      <>
        <PreviewBanner
          revisionId={snapshot.revision_id}
          expiresAt={snapshot.expires_at}
        />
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
                  <time dateTime={article.publishedAt}>
                    {formatArticleDate(article.publishedAt)}
                  </time>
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
                {article.coverImage?.src ? (
                  <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-2xl bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={article.coverImage.src}
                      alt={article.coverImage.alt || article.title}
                      className="h-full w-full object-cover"
                      style={coverFocusStyle(article.coverImage)}
                    />
                  </div>
                ) : null}
                {article.keywords.length > 0 ? (
                  <div className="flex flex-wrap gap-2 mt-5">
                    {article.keywords.map((keyword) => (
                      <ArticleTag key={keyword} label={keyword} />
                    ))}
                  </div>
                ) : null}
              </header>
              <ArticleToc items={tocItems} />
              <ArticleContent sections={article.sections} />
              {article.faq && article.faq.length > 0 ? (
                <FaqSection
                  items={article.faq}
                  className="mt-8 !bg-transparent !border-0 !py-8"
                />
              ) : null}
            </article>
            <aside className="mt-12 p-6 bg-primary-50 rounded-2xl border border-primary-100">
              <p className="text-gray-700 mb-4">
                Это черновик CMS. Публичный `/blog/{article.slug}` не меняется
                без pin.
              </p>
              <Link
                href="/blog"
                className={`inline-block bg-white text-primary-700 border border-primary-200 px-6 py-3 rounded-xl font-semibold hover:bg-primary-50 transition ${FOCUS_RING}`}
              >
                К списку блога
              </Link>
            </aside>
          </div>
        </div>
      </>
    )
  }

  const products = await getProductsServer()
  return (
    <>
      <PreviewBanner
        revisionId={snapshot.revision_id}
        expiresAt={snapshot.expires_at}
      />
      <HomeContent
        products={products}
        heroCopy={toHeroCopy(snapshot.payload.hero, snapshot.renderer_contract)}
      />
    </>
  )
}
