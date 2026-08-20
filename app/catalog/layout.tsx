import type { Metadata } from 'next'
import { getPageSeo } from '@/lib/seo/pages'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = getPageSeo('catalog')!.metadata

export default function CatalogLayout({ children }: { children: React.ReactNode }) {
  return children
}
