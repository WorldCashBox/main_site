import type { Metadata } from 'next'
import Link from 'next/link'
import SeoOnlyContent from '@/components/seo/SeoOnlyContent'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { SEO_CITIES } from '@/lib/seo/regions/cities'
import { cityHubPath, countProgrammaticPages } from '@/lib/seo/regions/build-landing'
import { SEO_INTENTS } from '@/lib/seo/regions/intents'
import { COMPANY } from '@/lib/site'

export const metadata: Metadata = buildPageMetadata({
  title: 'Кассовое оборудование в городах ДФО',
  description:
    'Онлайн-кассы, POS, ТСД и автоматизация бизнеса во Владивостоке, Приморье и городах Дальнего Востока. WorldCashbox — подбор, доставка и настройка под ключ.',
  path: '/regions',
})

const breadcrumbs = [
  { name: 'Главная', path: '/' },
  { name: 'Регионы', path: '/regions' },
]

export default function RegionsIndexPage() {
  const stats = countProgrammaticPages()
  const relatedLinks = SEO_CITIES.map((city) => ({
    name: `Кассовое оборудование — ${city.name}`,
    path: cityHubPath(city.slug),
  }))

  const benefits = [
    `Города: ${SEO_CITIES.map((c) => c.name).join(', ')}.`,
    `Направления: ${SEO_INTENTS.map((i) => i.h1).join(', ')}.`,
    `Всего посадочных страниц: ${stats.landings}.`,
  ]

  return (
    <div className="min-h-screen pt-20">
      <SeoOnlyContent
        path="/regions"
        h1="Кассовое оборудование в городах ДФО"
        description={String(metadata.description || '')}
        lead={`WorldCashbox поставляет и настраивает онлайн-кассы, POS-системы, ТСД и ПО для бизнеса Владивостока, Приморского края и Дальнего Востока. Офис: ${COMPANY.streetAddress}, ${COMPANY.addressLocality}.`}
        benefits={benefits}
        breadcrumbs={breadcrumbs}
        relatedLinks={relatedLinks}
        keywords={[
          'кассовое оборудование ДФО',
          'онлайн касса Владивосток',
          'кассы Приморский край',
        ]}
      />

      <section className="relative py-16 md:py-24 bg-gradient-to-br from-slate-900 via-primary-900 to-primary-800 text-white">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" aria-hidden />
        <div className="container mx-auto px-4 relative z-10 max-w-3xl text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold mb-4">Оставить заявку</h1>
          <p className="text-slate-200 mb-8 leading-relaxed">
            Подберём кассовое оборудование и настроим под ключ. Свяжитесь с менеджером WorldCashbox.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/contacts"
              className="inline-flex items-center justify-center rounded-xl bg-white text-primary-800 px-6 py-3.5 font-bold hover:bg-primary-50 transition"
            >
              Контакты
            </Link>
            <Link
              href="/catalog"
              className="inline-flex items-center justify-center rounded-xl border border-white/30 text-white px-6 py-3.5 font-semibold hover:bg-white/10 transition"
            >
              Каталог
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
