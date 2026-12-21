import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import VisibleSeoLanding from '@/components/seo/VisibleSeoLanding'
import { buildKupitMetadata, getKupitLanding, getKupitStaticParams } from '@/lib/seo/kupit'
import { SEO_CITIES } from '@/lib/seo/regions/cities'

type PageProps = {
  params: { slug: string }
}

export function generateStaticParams() {
  return getKupitStaticParams()
}

export function generateMetadata({ params }: PageProps): Metadata {
  return buildKupitMetadata(params.slug) || {}
}

export default function KupitLandingPage({ params }: PageProps) {
  const landing = getKupitLanding(params.slug)
  if (!landing) notFound()

  const cityLinks = SEO_CITIES.filter((city) =>
    ['vladivostok', 'ussuriysk', 'nakhodka', 'artem', 'khabarovsk', 'yuzhno-sakhalinsk'].includes(
      city.slug
    )
  ).map((city) => ({
    name: `Эвотор ${city.inLocative}`,
    path: `/kassy-evotor/${city.slug}`,
  }))

  return (
    <VisibleSeoLanding
      path={landing.path}
      eyebrow="Покупка · Владивосток"
      h1={landing.h1}
      lead={landing.lead}
      definition={landing.definition}
      benefits={landing.benefits}
      steps={landing.steps}
      faq={landing.faq}
      breadcrumbs={[
        { name: 'Главная', path: '/' },
        { name: 'Купить', path: '/kupit' },
        { name: landing.h1, path: landing.path },
      ]}
      relatedLinks={[...landing.related, ...cityLinks]}
      areaServed="Владивосток"
      ctaIntent={landing.h1}
      ctaCity="Владивосток"
    />
  )
}
