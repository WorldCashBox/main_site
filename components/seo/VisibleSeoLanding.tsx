import Link from 'next/link'
import { CheckCircle2, MapPin } from 'lucide-react'
import FaqSection from '@/components/seo/FaqSection'
import PageSeoExtras from '@/components/seo/PageSeoExtras'
import RegionLandingCta from '@/components/seo/RegionLandingCta'
import JsonLd from '@/components/seo/JsonLd'
import type { FaqItem } from '@/lib/seo/jsonld'
import { COMPANY, SITE_URL } from '@/lib/site'

export type VisibleSeoLandingProps = {
  path: string
  eyebrow?: string
  h1: string
  lead: string
  definition?: string
  benefits: string[]
  steps?: Array<{ title: string; text: string }>
  faq: FaqItem[]
  breadcrumbs: Array<{ name: string; path: string }>
  relatedLinks?: Array<{ name: string; path: string }>
  areaServed?: string
  ctaIntent: string
  ctaCity: string
}

function buildServiceJsonLd(props: VisibleSeoLandingProps) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: props.h1,
    description: props.lead,
    url: `${SITE_URL}${props.path}`,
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
    ...(props.areaServed
      ? { areaServed: { '@type': 'City', name: props.areaServed } }
      : {}),
  }
}

export default function VisibleSeoLanding({
  path,
  eyebrow,
  h1,
  lead,
  definition,
  benefits,
  steps = [],
  faq,
  breadcrumbs,
  relatedLinks = [],
  areaServed,
  ctaIntent,
  ctaCity,
}: VisibleSeoLandingProps) {
  return (
    <div className="min-h-screen pt-20 bg-gradient-to-br from-white via-primary-50/20 to-slate-50">
      <PageSeoExtras faq={faq} breadcrumbs={breadcrumbs} />
      <JsonLd
        data={buildServiceJsonLd({
          path,
          h1,
          lead,
          benefits,
          faq,
          breadcrumbs,
          areaServed,
          ctaIntent,
          ctaCity,
        })}
      />

      <section className="relative py-14 md:py-20 bg-gradient-to-br from-slate-900 via-primary-900 to-primary-800 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" aria-hidden />
        <div className="container mx-auto px-4 relative z-10 max-w-4xl text-center">
          {eyebrow && (
            <p className="inline-flex items-center gap-2 text-primary-200 text-sm font-semibold mb-4">
              <MapPin className="w-4 h-4" aria-hidden />
              {eyebrow}
            </p>
          )}
          <h1 className="text-3xl md:text-5xl font-extrabold mb-5 text-balance">{h1}</h1>
          {definition && (
            <p className="text-lg text-primary-100/90 mb-4 leading-relaxed">{definition}</p>
          )}
          <p className="text-base md:text-lg text-slate-200 mb-8 leading-relaxed">{lead}</p>
          <RegionLandingCta cityName={ctaCity} intentName={ctaIntent} />
        </div>
      </section>

      {breadcrumbs.length > 0 && (
        <nav className="container mx-auto px-4 pt-6 text-sm text-gray-500" aria-label="Навигация">
          <ol className="flex flex-wrap gap-2">
            {breadcrumbs.map((item, index) => (
              <li key={item.path} className="flex items-center gap-2">
                {index > 0 && <span aria-hidden>/</span>}
                {index === breadcrumbs.length - 1 ? (
                  <span className="text-gray-800">{item.name}</span>
                ) : (
                  <Link href={item.path} className="hover:text-primary-700">
                    {item.name}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      <section className="container mx-auto px-4 py-12 md:py-16 max-w-5xl">
        <div className="grid md:grid-cols-2 gap-10">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-5">Что входит в работу</h2>
            <ul className="space-y-3">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex gap-3 text-gray-700 leading-relaxed">
                  <CheckCircle2 className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" aria-hidden />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
          {steps.length > 0 && (
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-5">Как проходит запуск</h2>
              <ol className="space-y-4">
                {steps.map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-800 font-bold text-sm">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-gray-900">{step.title}</p>
                      <p className="text-gray-600 leading-relaxed">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <p className="mt-10 text-gray-600 leading-relaxed">
          Офис WorldCashbox: {COMPANY.streetAddress}, {COMPANY.addressLocality}. Телефон{' '}
          <a href={`tel:${COMPANY.phoneTel}`} className="text-primary-700 font-medium">
            {COMPANY.phone}
          </a>
          . Можно приехать, посмотреть оборудование и согласовать запуск.
        </p>

        {relatedLinks.length > 0 && (
          <div className="mt-10">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Смотрите также</h2>
            <div className="flex flex-wrap gap-2">
              {relatedLinks.map((link) => (
                <Link
                  key={link.path}
                  href={link.path}
                  className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 hover:border-primary-300 transition"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      <FaqSection items={faq} />
    </div>
  )
}
