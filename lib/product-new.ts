import { Product } from '@/data/products'

/** Сколько дней карточка считается новой после появления в каталоге */
export const NEW_PRODUCT_DAYS = 14

export function isNewProduct(product: Pick<Product, 'createdAt'>, now = Date.now()): boolean {
  if (!product.createdAt) return false
  const created = Date.parse(product.createdAt)
  if (Number.isNaN(created)) return false
  return now - created < NEW_PRODUCT_DAYS * 24 * 60 * 60 * 1000
}

export function sortNewProductsFirst<T extends Pick<Product, 'createdAt'>>(products: T[]): T[] {
  return [...products].sort((a, b) => Number(isNewProduct(b)) - Number(isNewProduct(a)))
}
