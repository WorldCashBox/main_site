'use client'

import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { getGaMeasurementId } from '@/lib/google-analytics'

export default function GoogleAnalytics() {
  const pathname = usePathname()
  const measurementId = getGaMeasurementId()
  if (!measurementId || pathname?.startsWith('/cms-preview/')) return null

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${measurementId}');
        `}
      </Script>
    </>
  )
}
