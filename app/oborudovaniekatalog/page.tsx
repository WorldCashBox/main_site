import EquipmentCatalogClient from '@/components/catalog/EquipmentCatalogClient'
import { getProductsServer } from '@/lib/products-server'
import { getCategoriesServer } from '@/lib/categories-server'

export const dynamic = 'force-dynamic'

export default async function EquipmentCatalogPage() {
  const [products, categories] = await Promise.all([
    getProductsServer(),
    getCategoriesServer(),
  ])
  return (
    <EquipmentCatalogClient
      initialProducts={products}
      categories={categories}
    />
  )
}
