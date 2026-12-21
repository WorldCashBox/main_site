import type { Metadata } from 'next'
import Link from 'next/link'
import VisibleSeoLanding from '@/components/seo/VisibleSeoLanding'
import { buildPageMetadata } from '@/lib/seo/metadata'
import {
  EVOTOR_MODELS,
  getKassyEvotorIndexFaq,
  KASSY_EVOTOR_INDEX_PATH,
} from '@/lib/seo/kassy-evotor'
import { SEO_CITIES } from '@/lib/seo/regions/cities'
import { COMPANY } from '@/lib/site'

export const metadata: Metadata = buildPageMetadata({
  title: 'Купить кассу Эвотор во Владивостоке',
  description:
    'Купить кассу Эвотор во Владивостоке: смарт-терминалы 5i, 6, 7.3 и 10, ФН, ОФД, регистрация и техподдержка. WorldCashbox — поставки по Приморью и ДФО.',
  path: KASSY_EVOTOR_INDEX_PATH,
})

export default function KassyEvotorIndexPage() {
  const faq = getKassyEvotorIndexFaq()

  return (
    <>
      <VisibleSeoLanding
        path={KASSY_EVOTOR_INDEX_PATH}
        eyebrow="Владивосток · партнёр Эвотор"
        h1="Купить кассу Эвотор во Владивостоке"
        definition="Смарт-терминалы Эвотор для магазина, кафе, услуг и курьеров: касса, фискальный накопитель и приложения в одном запуске."
        lead={`WorldCashbox подбирает Эвотор под точку, регистрирует ККТ и остаётся на техподдержке. Офис: ${COMPANY.streetAddress}, ${COMPANY.addressLocality}.`}
        benefits={[
          'Эвотор 5i, 6, 7.3, 10 и Power',
          'ФН 15/36, ОФД и регистрация в ФНС',
          'Маркировка, эквайринг и приложения',
          'Доставка по Приморью и Дальнему Востоку',
        ]}
        steps={[
          { title: 'Задача', text: 'Формат точки, маркировка, эквайринг и город.' },
          { title: 'Модель', text: 'Сравниваем линейку Эвотор и комплектацию.' },
          { title: 'Запуск', text: 'Поставка, регистрация ККТ, обучение кассира.' },
        ]}
        faq={faq}
        breadcrumbs={[
          { name: 'Главная', path: '/' },
          { name: 'Кассы Эвотор', path: KASSY_EVOTOR_INDEX_PATH },
        ]}
        relatedLinks={[
          { name: 'Эвотор во Владивостоке', path: '/kassy-evotor/vladivostok' },
          { name: 'Купить кассу Эвотор', path: '/kupit/kassu-evotor' },
          { name: 'Каталог онлайн-касс', path: '/catalog/onlainkassy' },
          { name: 'Акции', path: '/promotions' },
        ]}
        areaServed="Владивосток"
        ctaIntent="касса Эвотор"
        ctaCity="Владивосток"
      />

      <section className="container mx-auto px-4 pb-12 max-w-5xl">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Линейка Эвотор</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-12">
          {EVOTOR_MODELS.map((model) => (
            <Link
              key={model.slug}
              href={`/catalog/${model.slug}`}
              className="rounded-xl border border-gray-200 bg-white px-4 py-4 hover:border-primary-300 transition"
            >
              <span className="font-semibold text-gray-900">{model.name}</span>
              <span className="mt-2 block text-sm text-gray-600">{model.blurb}</span>
            </Link>
          ))}
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mb-4">Касса Эвотор в вашем городе</h2>
        <div className="flex flex-wrap gap-2">
          {SEO_CITIES.map((city) => (
            <Link
              key={city.slug}
              href={`/kassy-evotor/${city.slug}`}
              className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 hover:border-primary-300 transition"
            >
              Эвотор {city.inLocative}
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
