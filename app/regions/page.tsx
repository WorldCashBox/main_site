import type { Metadata } from 'next'
import Link from 'next/link'
import FaqSection from '@/components/seo/FaqSection'
import PageSeoExtras from '@/components/seo/PageSeoExtras'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { SEO_CITIES } from '@/lib/seo/regions/cities'
import { cityHubPath } from '@/lib/seo/regions/build-landing'
import { COMPANY } from '@/lib/site'

export const metadata: Metadata = buildPageMetadata({
  title: 'Эвотор и кассовое оборудование в городах ДФО',
  description:
    'Кассы Эвотор, онлайн-кассы, POS и ТСД во Владивостоке, Приморье и городах Дальнего Востока. WorldCashbox — подбор, доставка и настройка под ключ.',
  path: '/regions',
})

const breadcrumbs = [
  { name: 'Главная', path: '/' },
  { name: 'Регионы', path: '/regions' },
]

const faq = [
  {
    question: 'В каких городах работает WorldCashbox?',
    answer:
      'Офис во Владивостоке. Поставляем кассы Эвотор и другое оборудование по Приморскому краю и Дальнему Востоку.',
  },
  {
    question: 'Где купить Эвотор во Владивостоке?',
    answer: `В офисе WorldCashbox: ${COMPANY.streetAddress}, ${COMPANY.addressLocality}. Телефон ${COMPANY.phone}.`,
  },
]

export default function RegionsIndexPage() {
  return (
    <div className="min-h-screen pt-20 bg-gradient-to-br from-white via-primary-50/15 to-slate-50">
      <PageSeoExtras faq={faq} breadcrumbs={breadcrumbs} />
      <section className="relative py-14 md:py-20 bg-gradient-to-br from-slate-900 via-primary-900 to-primary-800 text-white">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" aria-hidden />
        <div className="container mx-auto px-4 relative z-10 max-w-4xl text-center">
          <h1 className="text-3xl md:text-5xl font-extrabold mb-5">
            Эвотор и кассы в городах Дальнего Востока
          </h1>
          <p className="text-lg text-slate-200 leading-relaxed">
            WorldCashbox поставляет онлайн-кассы Эвотор, POS и ТСД. Офис: {COMPANY.streetAddress},{' '}
            {COMPANY.addressLocality}. Выберите город — откроются страницы по запросам «Эвотор»,
            «онлайн-касса» и другим задачам точки.
          </p>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12 max-w-5xl">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SEO_CITIES.map((city) => (
            <div
              key={city.slug}
              className="rounded-xl border border-gray-200 bg-white px-4 py-4"
            >
              <p className="font-semibold text-gray-900">{city.name}</p>
              <p className="text-sm text-gray-500 mb-3">{city.region}</p>
              <div className="flex flex-col gap-1 text-sm">
                <Link href={`/kassy-evotor/${city.slug}`} className="text-primary-700 hover:underline">
                  Купить кассу Эвотор {city.inLocative}
                </Link>
                <Link href={cityHubPath(city.slug)} className="text-gray-600 hover:text-primary-700">
                  Кассовое оборудование {city.inLocative}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
      <FaqSection items={faq} />
    </div>
  )
}
