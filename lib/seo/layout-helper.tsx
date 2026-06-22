import type { Metadata } from 'next'
import FaqSection from '@/components/seo/FaqSection'
import PageSeoExtras from '@/components/seo/PageSeoExtras'
import RelatedArticles from '@/components/seo/RelatedArticles'
import { getPageSeo } from '@/lib/seo/pages'
import { getRelatedArticleSlugs } from '@/lib/seo/related-content'

export function createSeoLayout(key: string) {
  const seo = getPageSeo(key)

  if (!seo) {
    throw new Error(`Missing SEO config for route key: ${key}`)
  }

  const pageSeo = seo
  const metadata: Metadata = pageSeo.metadata
  const relatedSlugs = getRelatedArticleSlugs(key)

  async function SeoLayout({ children }: { children: React.ReactNode }) {
    return (
      <>
        <PageSeoExtras faq={pageSeo.faq} breadcrumbs={pageSeo.breadcrumbs} />
        {children}
        {relatedSlugs.length > 0 && <RelatedArticles slugs={relatedSlugs} />}
        {pageSeo.faq && pageSeo.faq.length > 0 && <FaqSection items={pageSeo.faq} />}
      </>
    )
  }

  return { metadata, SeoLayout }
}
