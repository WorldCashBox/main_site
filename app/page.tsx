import HomeContent from '@/components/HomeContent'
import { getPageSeo } from '@/lib/seo/pages'
import { getProductsServer } from '@/lib/products-server'
import { resolvePublicRenderSource } from '@/lib/cms-public'
import { DEFAULT_HERO_COPY } from '@/lib/cms-hero'

export const metadata = getPageSeo('home')!.metadata
export const dynamic = 'force-dynamic'

export default async function Home() {
  const products = await getProductsServer()
  const source = await resolvePublicRenderSource()
  const heroCopy =
    source.kind === 'cms' ? source.model.hero : DEFAULT_HERO_COPY
  return <HomeContent products={products} heroCopy={heroCopy} />
}
