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
import MobileBottomBar from '@/components/mobile/MobileBottomBar'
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
              <main className="pb-20 md:pb-0">{children}</main>
              <Footer />
              <MobileBottomBar />
              <AssistantWrapper />
              <Cart />
            </CartProvider>
          </ToastProvider>
        </AssistantProvider>
        {/* Site Chat — offset above BusinessAssistant (desktop) and MobileBottomBar (mobile). */}
        <script
          src="https://chat.worldcashbox.ru/widget/v1/loader.js"
          data-site-id="worldcashbox"
          data-offset-bottom="156"
          data-offset-right="32"
          data-offset-bottom-mobile="80"
          data-offset-right-mobile="12"
          async
        />
      </body>
    </html>
  )
}
