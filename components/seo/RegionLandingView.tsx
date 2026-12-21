import VisibleSeoLanding from '@/components/seo/VisibleSeoLanding'
import type { RegionLanding } from '@/lib/seo/regions/build-landing'
import { regionLandingPath } from '@/lib/seo/regions/build-landing'
import { SEO_CITIES } from '@/lib/seo/regions/cities'

type RegionLandingViewProps = {
  landing: RegionLanding
}

export default function RegionLandingView({ landing }: RegionLandingViewProps) {
  const nearbyCities = SEO_CITIES.filter(
    (city) => city.slug !== landing.city.slug && city.region === landing.city.region
  ).slice(0, 8)

  const relatedLinks = [
    { name: landing.relatedLabel, path: landing.relatedPath },
    { name: `Все услуги ${landing.city.inLocative}`, path: `/regions/${landing.city.slug}` },
    { name: 'Каталог', path: '/catalog' },
    { name: 'Контакты', path: '/contacts' },
    ...nearbyCities.map((city) => ({
      name: `${landing.intent.h1} — ${city.name}`,
      path:
        landing.intent.slug === 'evotor'
          ? `/kassy-evotor/${city.slug}`
          : regionLandingPath(city.slug, landing.intent.slug),
    })),
  ]

  return (
    <VisibleSeoLanding
      path={landing.path}
      eyebrow={`${landing.city.name} · ${landing.city.region}`}
      h1={landing.h1}
      lead={landing.lead}
      definition={`${landing.intent.name} — ${landing.definition}`}
      benefits={landing.benefits}
      steps={landing.steps}
      faq={landing.faq}
      breadcrumbs={landing.breadcrumbs}
      relatedLinks={relatedLinks}
      areaServed={landing.city.name}
      ctaIntent={landing.intent.name}
      ctaCity={landing.city.name}
    />
  )
}
