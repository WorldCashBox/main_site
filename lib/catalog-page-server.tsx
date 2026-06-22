import CategoryProductsClient from '@/components/catalog/CategoryProductsClient'
import { filterCatalogProducts, CatalogFilterSlug } from '@/lib/catalog-filters'
import { CATALOG_PAGE_CONFIG } from '@/lib/catalog-pages'
import { getProductsServer } from '@/lib/products-server'

export async function renderCatalogCategoryPage(slug: CatalogFilterSlug) {
  const products = await getProductsServer()
  const initialProducts = filterCatalogProducts(slug, products)
  const config = CATALOG_PAGE_CONFIG[slug]

  return <CategoryProductsClient config={config} initialProducts={initialProducts} />
}
