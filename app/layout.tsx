import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { AssistantProvider } from '@/contexts/AssistantContext'
import { CartProvider } from '@/contexts/CartContext'
import { ToastProvider } from '@/contexts/ToastContext'
import AssistantWrapper from '@/components/AssistantWrapper'
import Cart from '@/components/Cart'
import YandexMetrika from '@/components/analytics/YandexMetrika'
import GoogleAnalytics from '@/components/analytics/GoogleAnalytics'
import JsonLd from '@/components/seo/JsonLd'
import { buildOrganizationJsonLd } from '@/lib/seo/jsonld'
import { rootMetadata } from '@/lib/seo/metadata'
import { absoluteUrl } from '@/lib/site'

const inter = Inter({ subsets: ['latin', 'cyrillic'] })

export const metadata: Metadata = {
  ...rootMetadata,
  alternates: {
    canonical: absoluteUrl('/'),
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ru">
      <body className={inter.className}>
        <YandexMetrika />
        <GoogleAnalytics />
        <JsonLd data={buildOrganizationJsonLd()} />
        <AssistantProvider>
          <ToastProvider>
            <CartProvider>
              <Header />
              <main>{children}</main>
              <Footer />
              <AssistantWrapper />
              <Cart />
            </CartProvider>
          </ToastProvider>
        </AssistantProvider>
      </body>
    </html>
  )
}
