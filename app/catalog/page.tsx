import ProductsCatalog from '@/components/ProductsCatalog'
import FaqSection from '@/components/seo/FaqSection'
import PageSeoExtras from '@/components/seo/PageSeoExtras'
import { getPageSeo } from '@/lib/seo/pages'
import { getProductsServer } from '@/lib/products-server'

export const dynamic = 'force-dynamic'

export default async function CatalogPage() {
  const seo = getPageSeo('catalog')
  const products = await getProductsServer()

  return (
    <>
      {seo && <PageSeoExtras faq={seo.faq} breadcrumbs={seo.breadcrumbs} />}
      <div className="min-h-screen pt-20">
        <ProductsCatalog showAll={true} initialProducts={products} />
      </div>
      {seo?.faq && <FaqSection items={seo.faq} />}
    </>
  )
}
