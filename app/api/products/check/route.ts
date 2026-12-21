import { NextResponse } from 'next/server'
import { getProductsServer } from '@/lib/products-server'
import { availability } from '@/lib/availability'

export async function POST(request: Request) {
  const items = await request.json().catch(() => null)
  if (!Array.isArray(items) || !items.length || items.length > 500 ||
      items.some(i => !i || typeof i.id !== 'string' || !Number.isSafeInteger(i.quantity) || i.quantity < 1)) {
    return NextResponse.json({ error: 'Проверьте состав корзины.' }, { status: 400 })
  }
  const products = await getProductsServer()
  if (!products.length) return NextResponse.json({ error: 'Каталог временно недоступен.' }, { status: 503 })
  const byId = new Map(products.map(p => [p.id, p]))
  const quantities = new Map<string, number>()
  for (const item of items) {
    const product = byId.get(item.id)
    const quantity = (quantities.get(item.id) ?? 0) + item.quantity
    quantities.set(item.id, quantity)
    if (!product || !availability(product).orderable ||
        (product.category !== 'services' && product.sales?.backorder === false &&
          product.stock !== undefined && quantity > product.stock)) {
      return NextResponse.json({ error: product
        ? 'Проверьте количество или удалите недоступный товар «' + product.name + '».'
        : 'Один из товаров снят с продажи. Обновите корзину.' }, { status: 409 })
    }
    if (product.price !== item.price || product.name !== item.name) {
      return NextResponse.json({ error: 'Карточка изменилась. Добавьте «' + product.name + '» заново.' }, { status: 409 })
    }
  }
  return NextResponse.json({ ok: true })
}
