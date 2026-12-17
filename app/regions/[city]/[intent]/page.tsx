import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import RegionLandingView from '@/components/seo/RegionLandingView'
import {
  buildRegionLanding,
  buildRegionLandingMetadata,
  getAllRegionStaticParams,
} from '@/lib/seo/regions/build-landing'

type PageProps = {
  params: { city: string; intent: string }
}

export function generateStaticParams() {
  return getAllRegionStaticParams()
}

export function generateMetadata({ params }: PageProps): Metadata {
  return buildRegionLandingMetadata(params.city, params.intent) || {}
}

export default function RegionIntentPage({ params }: PageProps) {
  const landing = buildRegionLanding(params.city, params.intent)
  if (!landing) notFound()
  return <RegionLandingView landing={landing} />
}
