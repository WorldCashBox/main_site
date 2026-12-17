import JsonLd from '@/components/seo/JsonLd'
import PageSeoExtras from '@/components/seo/PageSeoExtras'
import type { FaqItem } from '@/lib/seo/jsonld'
import { COMPANY, SITE_URL } from '@/lib/site'

type SeoOnlyContentProps = {
  path: string
  h1: string
  description: string
  lead: string
  definition?: string
  benefits?: string[]
  steps?: Array<{ title: string; text: string }>
  faq?: FaqItem[]
  breadcrumbs?: Array<{ name: string; path: string }>
  keywords?: string[]
  areaServed?: string
  relatedLinks?: Array<{ name: string; path: string }>
}

/**
 * SEO-контент только для поисковиков: title/description уже в metadata,
 * здесь — JSON-LD с полным текстом. В UI не рендерится.
 */
export default function SeoOnlyContent({
  path,
  h1,
  description,
  lead,
  definition,
  benefits = [],
  steps = [],
  faq = [],
  breadcrumbs = [],
  keywords = [],
  areaServed,
  relatedLinks = [],
}: SeoOnlyContentProps) {
  const articleParts = [
    h1,
    definition ? `${h1}: ${definition}` : '',
    lead,
    benefits.length ? `Преимущества: ${benefits.join('. ')}.` : '',
    steps.length
      ? `Этапы: ${steps.map((s, i) => `${i + 1}. ${s.title} — ${s.text}`).join(' ')}`
      : '',
    keywords.length ? `Ключевые запросы: ${keywords.join(', ')}.` : '',
  ]
    .filter(Boolean)
    .join('\n\n')

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebPage',
      '@id': `${SITE_URL}${path}#webpage`,
      url: `${SITE_URL}${path}`,
      name: h1,
      description,
      inLanguage: 'ru-RU',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: {
        '@type': 'Service',
        name: h1,
        description: [description, lead, definition].filter(Boolean).join(' '),
        provider: {
          '@type': 'LocalBusiness',
          name: COMPANY.name,
          telephone: COMPANY.phoneTel,
          address: {
            '@type': 'PostalAddress',
            streetAddress: COMPANY.streetAddress,
            addressLocality: COMPANY.addressLocality,
            addressRegion: COMPANY.addressRegion,
            postalCode: COMPANY.postalCode,
            addressCountry: COMPANY.addressCountry,
          },
        },
        ...(areaServed
          ? { areaServed: { '@type': 'City', name: areaServed } }
          : {}),
      },
      mainEntity: {
        '@type': 'Article',
        headline: h1,
        description,
        articleBody: articleParts,
        inLanguage: 'ru-RU',
        author: { '@type': 'Organization', name: COMPANY.name },
        publisher: { '@type': 'Organization', name: COMPANY.name },
      },
      keywords: keywords.join(', '),
      ...(relatedLinks.length
        ? {
            relatedLink: relatedLinks.map((link) => `${SITE_URL}${link.path}`),
          }
        : {}),
    },
  ]

  return (
    <>
      <PageSeoExtras faq={faq} breadcrumbs={breadcrumbs} />
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': graph }} />
    </>
  )
}
