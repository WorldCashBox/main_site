import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import RegionLandingView from '@/components/seo/RegionLandingView'
import {
  buildRegionLanding,
  buildRegionLandingMetadata,
  getBuildRegionStaticParams,
} from '@/lib/seo/regions/build-landing'

type PageProps = {
  params: { city: string; intent: string }
}

/** Остальные city×intent из sitemap генерируются по запросу. */
export const dynamicParams = true

export function generateStaticParams() {
  return getBuildRegionStaticParams()
}

export function generateMetadata({ params }: PageProps): Metadata {
  return buildRegionLandingMetadata(params.city, params.intent) || {}
}

export default function RegionIntentPage({ params }: PageProps) {
  if (params.intent === 'evotor') {
    redirect(`/kassy-evotor/${params.city}`)
  }
  const landing = buildRegionLanding(params.city, params.intent)
  if (!landing) notFound()
  return <RegionLandingView landing={landing} />
}
