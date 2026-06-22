import JsonLd from '@/components/seo/JsonLd'
import { buildBreadcrumbJsonLd, buildFaqJsonLd } from '@/lib/seo/jsonld'
import type { FaqItem } from '@/lib/seo/jsonld'

type PageSeoExtrasProps = {
  faq?: FaqItem[]
  breadcrumbs?: Array<{ name: string; path: string }>
}

export default function PageSeoExtras({ faq, breadcrumbs }: PageSeoExtrasProps) {
  return (
    <>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      )}
      {faq && faq.length > 0 && <JsonLd data={buildFaqJsonLd(faq)} />}
    </>
  )
}
