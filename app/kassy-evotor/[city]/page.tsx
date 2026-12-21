import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import VisibleSeoLanding from '@/components/seo/VisibleSeoLanding'
import {
  buildKassyEvotorLanding,
  buildKassyEvotorLandingMetadata,
  EVOTOR_MODELS,
  getKassyEvotorCityStaticParams,
  resolveKassyEvotorCity,
} from '@/lib/seo/kassy-evotor'
import { SEO_CITIES } from '@/lib/seo/regions/cities'

type PageProps = {
  params: { city: string }
}

export function generateStaticParams() {
  return getKassyEvotorCityStaticParams()
}

export function generateMetadata({ params }: PageProps): Metadata {
  return buildKassyEvotorLandingMetadata(params.city) || {}
}

export default function KassyEvotorCityPage({ params }: PageProps) {
  const resolved = resolveKassyEvotorCity(params.city)
  if (!resolved) notFound()
  if (resolved.slug !== params.city) {
    redirect(`/kassy-evotor/${resolved.slug}`)
  }

  const landing = buildKassyEvotorLanding(params.city)
  if (!landing) notFound()

  const nearby = SEO_CITIES.filter(
    (city) => city.slug !== landing.city.slug && city.region === landing.city.region
  ).slice(0, 8)

  return (
    <VisibleSeoLanding
      path={landing.path}
      eyebrow={`${landing.city.region} · кассы Эвотор`}
      h1={landing.h1}
      lead={`${landing.lead} ${landing.note}`}
      definition={`Купить Эвотор ${landing.city.inLocative} можно в WorldCashbox: подбор модели, ФН, регистрация ККТ и запуск.`}
      benefits={landing.benefits}
      steps={landing.steps}
      faq={landing.faq}
      breadcrumbs={landing.breadcrumbs}
      relatedLinks={[
        { name: 'Все кассы Эвотор', path: '/kassy-evotor' },
        { name: 'Купить кассу Эвотор', path: '/kupit/kassu-evotor' },
        ...EVOTOR_MODELS.slice(0, 3).map((model) => ({
          name: model.name,
          path: `/catalog/${model.slug}`,
        })),
        ...nearby.map((city) => ({
          name: `Эвотор ${city.inLocative}`,
          path: `/kassy-evotor/${city.slug}`,
        })),
      ]}
      areaServed={landing.city.name}
      ctaIntent="касса Эвотор"
      ctaCity={landing.city.name}
    />
  )
}
