import HomeContent from '@/components/HomeContent'
import { getPageSeo } from '@/lib/seo/pages'
import { getProductsServer } from '@/lib/products-server'
import { getCategoriesServer } from '@/lib/categories-server'
import { resolvePublicRenderSource } from '@/lib/cms-public'
import { DEFAULT_HERO_COPY } from '@/lib/cms-hero'

export const metadata = getPageSeo('home')!.metadata
export const dynamic = 'force-dynamic'

export default async function Home() {
  const [products, categories] = await Promise.all([
    getProductsServer(),
    getCategoriesServer(),
  ])
  const source = await resolvePublicRenderSource()
  const cmsHero = source.kind === 'cms' ? source.model.hero : null
  const cmsMentionsGeo =
    !!cmsHero &&
    `${cmsHero.title_line_1} ${cmsHero.title_line_2} ${cmsHero.lead}`.toLowerCase().includes('владивосток') &&
    `${cmsHero.title_line_1} ${cmsHero.title_line_2} ${cmsHero.lead}`.toLowerCase().includes('эвотор')
  const heroCopy = cmsHero && cmsMentionsGeo ? cmsHero : DEFAULT_HERO_COPY
  return (
    <HomeContent products={products} categories={categories} heroCopy={heroCopy} />
  )
}
