import { readFile } from 'fs/promises'
import { join } from 'path'
import { unstable_noStore as noStore } from 'next/cache'
import { Product } from '@/data/products'

const productsJsonPath = join(process.cwd(), 'data', 'products.json')

export async function getProductsServer(): Promise<Product[]> {
  noStore()
  try {
    const content = await readFile(productsJsonPath, 'utf-8')
    const products = JSON.parse(content)
    return Array.isArray(products) ? products : []
  } catch {
    return []
  }
}

export async function getProductByIdServer(id: string): Promise<Product | null> {
  const products = await getProductsServer()
  return products.find((product) => product.id === id) ?? null
}
