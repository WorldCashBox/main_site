import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import VisibleSeoLanding from '@/components/seo/VisibleSeoLanding'
import {
  buildEvotorModelMetadata,
  getEvotorModelLanding,
  getEvotorModelStaticParams,
} from '@/lib/seo/evotor-models'

type PageProps = {
  params: { slug: string }
}

export const dynamicParams = false

export function generateStaticParams() {
  return getEvotorModelStaticParams()
}

export function generateMetadata({ params }: PageProps): Metadata {
  return buildEvotorModelMetadata(params.slug) || {}
}

export default function EvotorModelPage({ params }: PageProps) {
  const landing = getEvotorModelLanding(params.slug)
  if (!landing) notFound()

  return (
    <>
      <VisibleSeoLanding
        path={landing.path}
        eyebrow="Эвотор · Владивосток"
        h1={landing.h1}
        lead={landing.lead}
        definition={landing.definition}
        benefits={landing.benefits}
        faq={landing.faq}
        breadcrumbs={[
          { name: 'Главная', path: '/' },
          { name: 'Кассы Эвотор', path: '/kassy-evotor' },
          { name: landing.name, path: landing.path },
        ]}
        relatedLinks={[
          { name: 'Все кассы Эвотор', path: '/kassy-evotor' },
          { name: 'Карточка в каталоге', path: `/products/${landing.productId}` },
          { name: 'Купить кассу Эвотор', path: '/kupit/kassu-evotor' },
          { name: 'Эвотор во Владивостоке', path: '/kassy-evotor/vladivostok' },
        ]}
        areaServed="Владивосток"
        ctaIntent={landing.name}
        ctaCity="Владивосток"
      />
      <div className="container mx-auto px-4 pb-12 max-w-5xl">
        <Link
          href={`/products/${landing.productId}`}
          className="inline-flex rounded-xl bg-primary-700 text-white px-5 py-3 font-semibold hover:bg-primary-800 transition"
        >
          Открыть {landing.name} в каталоге
        </Link>
      </div>
    </>
  )
}
