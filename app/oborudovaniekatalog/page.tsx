import EquipmentCatalogClient from '@/components/catalog/EquipmentCatalogClient'
import { getProductsServer } from '@/lib/products-server'

export const dynamic = 'force-dynamic'

export default async function EquipmentCatalogPage() {
  const products = await getProductsServer()
  return <EquipmentCatalogClient initialProducts={products} />
}
