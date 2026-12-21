import Link from 'next/link'
import FaqSection from '@/components/seo/FaqSection'
import PageSeoExtras from '@/components/seo/PageSeoExtras'
import RegionLandingCta from '@/components/seo/RegionLandingCta'
import type { CityHub } from '@/lib/seo/regions/build-landing'
import { COMPANY } from '@/lib/site'

type CityHubViewProps = {
  hub: CityHub
}

export default function CityHubView({ hub }: CityHubViewProps) {
  return (
    <div className="min-h-screen pt-20 bg-gradient-to-br from-white via-primary-50/15 to-slate-50">
      <PageSeoExtras faq={hub.faq} breadcrumbs={hub.breadcrumbs} />

      <section className="relative py-14 md:py-20 bg-gradient-to-br from-slate-900 via-primary-900 to-primary-800 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" aria-hidden />
        <div className="container mx-auto px-4 relative z-10 max-w-4xl text-center">
          <p className="text-primary-200 text-sm font-semibold mb-4">{hub.city.region}</p>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-5 text-balance">{hub.h1}</h1>
          <p className="text-lg text-slate-200 mb-8 leading-relaxed">{hub.lead}</p>
          <RegionLandingCta cityName={hub.city.name} intentName="кассовое оборудование" />
        </div>
      </section>

      <section className="container mx-auto px-4 py-12 md:py-16 max-w-5xl">
        <p className="text-gray-600 mb-10 leading-relaxed max-w-3xl">
          Офис WorldCashbox — во Владивостоке ({COMPANY.streetAddress}). Для клиентов {hub.city.genitive}{' '}
          доступны поставка оборудования, удалённая настройка, регистрация ККТ и выезд инженера по
          согласованию. Ниже — популярные запросы {hub.city.inLocative}.
        </p>

        <div className="space-y-10">
          {hub.groups.map((group) => (
            <div key={group.key}>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{group.title}</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {group.items.map((item) => (
                  <Link
                    key={item.slug}
                    href={item.slug === 'evotor' ? `/kassy-evotor/${hub.city.slug}` : item.path}
                    className="rounded-xl border border-gray-200 bg-white px-4 py-4 hover:border-primary-300 hover:shadow-sm transition"
                  >
                    <span className="font-semibold text-gray-900">{item.h1}</span>
                    <span className="mt-2 block text-sm text-primary-700">Подробнее</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link
            href="/kassy-evotor"
            className="rounded-xl bg-primary-700 text-white px-5 py-3 font-semibold hover:bg-primary-800 transition"
          >
            Кассы Эвотор
          </Link>
          <Link
            href="/catalog"
            className="rounded-xl border border-gray-200 bg-white px-5 py-3 font-semibold text-gray-800 hover:border-primary-300 transition"
          >
            Каталог
          </Link>
          <Link
            href="/regions"
            className="rounded-xl border border-gray-200 bg-white px-5 py-3 font-semibold text-gray-800 hover:border-primary-300 transition"
          >
            Все регионы
          </Link>
        </div>
      </section>

      <FaqSection items={hub.faq} title={`WorldCashbox ${hub.city.inLocative}`} />
    </div>
  )
}
