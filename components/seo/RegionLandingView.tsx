import Link from 'next/link'
import SeoOnlyContent from '@/components/seo/SeoOnlyContent'
import RegionLandingCta from '@/components/seo/RegionLandingCta'
import type { RegionLanding } from '@/lib/seo/regions/build-landing'
import { regionLandingPath } from '@/lib/seo/regions/build-landing'
import { SEO_CITIES } from '@/lib/seo/regions/cities'

type RegionLandingViewProps = {
  landing: RegionLanding
}

/** Видимо — короткий CTA. Полный SEO-текст — в metadata + JSON-LD. */
export default function RegionLandingView({ landing }: RegionLandingViewProps) {
  const nearbyCities = SEO_CITIES.filter(
    (city) => city.slug !== landing.city.slug && city.region === landing.city.region
  ).slice(0, 8)

  const relatedLinks = [
    { name: landing.relatedLabel, path: landing.relatedPath },
    { name: 'Каталог', path: '/catalog' },
    { name: 'Контакты', path: '/contacts' },
    ...nearbyCities.map((city) => ({
      name: `${landing.intent.h1} — ${city.name}`,
      path: regionLandingPath(city.slug, landing.intent.slug),
    })),
  ]

  return (
    <div className="min-h-screen pt-20">
      <SeoOnlyContent
        path={landing.path}
        h1={landing.h1}
        description={landing.description}
        lead={landing.lead}
        definition={landing.definition}
        benefits={landing.benefits}
        steps={landing.steps}
        faq={landing.faq}
        breadcrumbs={landing.breadcrumbs}
        keywords={landing.keywords}
        areaServed={landing.city.name}
        relatedLinks={relatedLinks}
      />

      <section className="relative py-16 md:py-24 bg-gradient-to-br from-slate-900 via-primary-900 to-primary-800 text-white">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" aria-hidden />
        <div className="container mx-auto px-4 relative z-10 max-w-3xl text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold mb-4">{landing.intent.h1}</h1>
          <p className="text-slate-200 mb-8 leading-relaxed">
            Подбор, поставка и настройка под ключ. Оставьте заявку — менеджер WorldCashbox свяжется
            с вами.
          </p>
          <RegionLandingCta cityName={landing.city.name} intentName={landing.intent.name} />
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
