import type { Product } from '@/data/products'

export async function checkOrder(items: { product: Product; quantity: number }[]) {
  const response = await fetch('/api/products/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(items.map(({ product, quantity }) => ({
      id: product.id, price: product.price, name: product.name, quantity,
    }))),
  })
  const result = await response.json()
  if (!response.ok || !result.ok) throw new Error(result.error || 'Не удалось проверить наличие.')
}
