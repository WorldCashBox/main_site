/**
 * Яндекс.Метрика — цели и Enhanced Ecommerce (dataLayer).
 */
import type { Product } from '@/data/products'

export const METRIKA_GOALS = {
  LEAD_FORM: 'lead_form',
  ADD_TO_CART: 'add_to_cart',
  PRODUCT_VIEW: 'product_view',
  CART_OPEN: 'cart_open',
  ASSISTANT_OPEN: 'assistant_open',
  ORDER_START: 'order_start',
} as const

/** Основной счётчик worldcashbox.ru (API + Вебмастер). */
export const WORLD_CASHBOX_METRIKA_ID = 49121116

export function getMetrikaCounterId(): number | null {
  const raw = process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID
  if (raw && /^\d+$/.test(raw)) return Number(raw)
  return WORLD_CASHBOX_METRIKA_ID
}

function pushDataLayer(payload: Record<string, unknown>): void {
  if (typeof window === 'undefined') return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push(payload)
}

export function productToMetrikaItem(product: Product, quantity = 1) {
  return {
    id: product.id,
    name: product.name,
    price: product.price ?? 0,
    category: product.category,
    brand: product.subcategory || product.category,
    quantity,
  }
}

export function reachMetrikaGoal(
  goal: string,
  params?: Record<string, unknown>
): void {
  const counterId = getMetrikaCounterId()
  if (!counterId || typeof window === 'undefined') return

  const ym = window.ym
  if (typeof ym !== 'function') return

  ym(counterId, 'reachGoal', goal, params)
}

/** ClientID из cookie `_ym_uid` (для серверного Measurement Protocol). */
export function getMetrikaClientId(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|;\s*)_ym_uid=([^;]+)/)
  const value = match?.[1]?.trim()
  return value && /^\d{6,19}$/.test(value) ? value : null
}

export function trackProductDetail(product: Product): void {
  pushDataLayer({
    ecommerce: {
      currencyCode: 'RUB',
      detail: {
        products: [productToMetrikaItem(product)],
      },
    },
  })
  reachMetrikaGoal(METRIKA_GOALS.PRODUCT_VIEW, {
    product_id: product.id,
    product_name: product.name,
  })
}

export function trackAddToCart(product: Product, quantity = 1): void {
  pushDataLayer({
    ecommerce: {
      currencyCode: 'RUB',
      add: {
        products: [productToMetrikaItem(product, quantity)],
      },
    },
  })
  reachMetrikaGoal(METRIKA_GOALS.ADD_TO_CART, {
    product_id: product.id,
    product_name: product.name,
    quantity,
  })
}

export function trackRemoveFromCart(product: Product, quantity = 1): void {
  pushDataLayer({
    ecommerce: {
      currencyCode: 'RUB',
      remove: {
        products: [productToMetrikaItem(product, quantity)],
      },
    },
  })
}

export function trackCartOpen(): void {
  reachMetrikaGoal(METRIKA_GOALS.CART_OPEN)
}

export function trackAssistantOpen(): void {
  reachMetrikaGoal(METRIKA_GOALS.ASSISTANT_OPEN)
}

export function trackBeginCheckout(
  items: Array<{ product: Product; quantity: number }>
): void {
  const products = items.map((item) =>
    productToMetrikaItem(item.product, item.quantity)
  )

  pushDataLayer({
    ecommerce: {
      currencyCode: 'RUB',
      checkout: {
        actionField: { step: 1 },
        products,
      },
    },
  })
}

export function trackOrderStart(
  items: Array<{ product: Product; quantity: number }>
): void {
  trackBeginCheckout(items)
  reachMetrikaGoal(METRIKA_GOALS.ORDER_START, {
    items_count: items.length,
    total_quantity: items.reduce((sum, item) => sum + item.quantity, 0),
  })
}

export function trackPurchase(
  items: Array<{ product: Product; quantity: number }>,
  orderId: string
): void {
  const products = items.map((item) =>
    productToMetrikaItem(item.product, item.quantity)
  )
  const revenue = products.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  )

  pushDataLayer({
    ecommerce: {
      currencyCode: 'RUB',
      purchase: {
        actionField: {
          id: orderId,
          revenue,
        },
        products,
      },
    },
  })
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[]
    ym?: (counterId: number, method: string, ...args: unknown[]) => void
  }
}

export {}
