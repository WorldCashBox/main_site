import ProductsCatalog from '@/components/ProductsCatalog'
import PageSeoExtras from '@/components/seo/PageSeoExtras'
import { getPageSeo } from '@/lib/seo/pages'

export default function CatalogPage() {
  const seo = getPageSeo('catalog')

  return (
    <>
      {seo && <PageSeoExtras faq={seo.faq} breadcrumbs={seo.breadcrumbs} />}
      <div className="min-h-screen pt-20">
        <ProductsCatalog showAll={true} />
      </div>
    </>
  )
}
