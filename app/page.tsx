import HomeContent from '@/components/HomeContent'
import { getPageSeo } from '@/lib/seo/pages'
import { getProductsServer } from '@/lib/products-server'

export const metadata = getPageSeo('home')!.metadata
export const dynamic = 'force-dynamic'

export default async function Home() {
  const products = await getProductsServer()
  return <HomeContent products={products} />
}
