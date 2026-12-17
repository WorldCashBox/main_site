import Link from 'next/link'
import SeoOnlyContent from '@/components/seo/SeoOnlyContent'
import RegionLandingCta from '@/components/seo/RegionLandingCta'
import type { CityHub } from '@/lib/seo/regions/build-landing'

type CityHubViewProps = {
  hub: CityHub
}

/** Видимо — короткий CTA. Каталог интентов и тексты — в JSON-LD. */
export default function CityHubView({ hub }: CityHubViewProps) {
  const relatedLinks = hub.groups.flatMap((group) =>
    group.items.map((item) => ({ name: item.h1, path: item.path }))
  )

  const benefits = hub.groups.map(
    (group) => `${group.title}: ${group.items.map((i) => i.h1).join(', ')}`
  )

  return (
    <div className="min-h-screen pt-20">
      <SeoOnlyContent
        path={hub.path}
        h1={hub.h1}
        description={hub.description}
        lead={hub.lead}
        benefits={benefits}
        faq={hub.faq}
        breadcrumbs={hub.breadcrumbs}
        areaServed={hub.city.name}
        relatedLinks={relatedLinks}
        keywords={[
          `кассовое оборудование ${hub.city.name}`,
          `онлайн касса ${hub.city.name}`,
          `POS ${hub.city.name}`,
        ]}
      />

      <section className="relative py-16 md:py-24 bg-gradient-to-br from-slate-900 via-primary-900 to-primary-800 text-white">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" aria-hidden />
        <div className="container mx-auto px-4 relative z-10 max-w-3xl text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold mb-4">Кассовое оборудование</h1>
          <p className="text-slate-200 mb-8 leading-relaxed">
            Подбор, поставка и настройка под ключ. Оставьте заявку — менеджер WorldCashbox свяжется
            с вами.
          </p>
          <RegionLandingCta cityName={hub.city.name} intentName="кассовое оборудование" />
          <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm">
            <Link
              href="/catalog"
              className="underline underline-offset-2 text-primary-100 hover:text-white"
            >
              Каталог
            </Link>
            <Link
              href="/contacts"
              className="underline underline-offset-2 text-primary-100 hover:text-white"
            >
              Контакты
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
