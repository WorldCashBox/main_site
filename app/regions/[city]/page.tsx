import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CityHubView from '@/components/seo/CityHubView'
import {
  buildCityHub,
  buildCityHubMetadata,
  getAllCityStaticParams,
} from '@/lib/seo/regions/build-landing'

type PageProps = {
  params: { city: string }
}

export function generateStaticParams() {
  return getAllCityStaticParams()
}

export function generateMetadata({ params }: PageProps): Metadata {
  return buildCityHubMetadata(params.city) || {}
}

export default function CityHubPage({ params }: PageProps) {
  const hub = buildCityHub(params.city)
  if (!hub) notFound()
  return <CityHubView hub={hub} />
}
