/**
 * Яндекс.Метрика — хелперы для целей.
 * ID счётчика: NEXT_PUBLIC_YANDEX_METRIKA_ID
 *
 * Цели для настройки в интерфейсе Метрики:
 * - lead_form   — успешная отправка заявки
 * - add_to_cart — добавление товара в корзину
 *
 * Клики по tel: и mailto: отслеживаются автоматически (trackLinks: true).
 */

export const METRIKA_GOALS = {
  LEAD_FORM: 'lead_form',
  ADD_TO_CART: 'add_to_cart',
} as const

export function getMetrikaCounterId(): number | null {
  const raw = process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID
  if (!raw || !/^\d+$/.test(raw)) return null
  return Number(raw)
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

declare global {
  interface Window {
    ym?: (counterId: number, method: string, ...args: unknown[]) => void
  }
}

export {}
