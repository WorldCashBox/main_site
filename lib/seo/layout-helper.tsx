import type { Metadata } from 'next'
import PageSeoExtras from '@/components/seo/PageSeoExtras'
import { getPageSeo } from '@/lib/seo/pages'

export function createSeoLayout(key: string) {
  const seo = getPageSeo(key)

  if (!seo) {
    throw new Error(`Missing SEO config for route key: ${key}`)
  }

  const pageSeo = seo
  const metadata: Metadata = pageSeo.metadata

  function SeoLayout({ children }: { children: React.ReactNode }) {
    return (
      <>
        <PageSeoExtras faq={pageSeo.faq} breadcrumbs={pageSeo.breadcrumbs} />
        {children}
      </>
    )
  }

  return { metadata, SeoLayout }
}
