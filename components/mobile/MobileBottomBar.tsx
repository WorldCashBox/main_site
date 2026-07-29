'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, LayoutGrid, MessageCircle, ShoppingCart } from 'lucide-react'
import { useAssistant } from '@/contexts/AssistantContext'
import { useCart } from '@/contexts/CartContext'

const catalogActivePrefixes = [
  '/catalog',
  '/oborudovaniekatalog',
  '/videonabludenie',
  '/programmnoeobespechenie',
  '/gotovye-komplekty',
  '/datamobile',
]

export default function MobileBottomBar() {
  const pathname = usePathname()
  const { toggleCart, totalItems } = useCart()
  const { openAssistant } = useAssistant()

  if (pathname?.startsWith('/admin')) return null

  const isHome = pathname === '/'
  const isCatalog = catalogActivePrefixes.some(
    (prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`)
  )

  const itemClass = (active: boolean) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 min-h-12 py-2 text-[11px] font-medium transition-colors ${
      active ? 'text-primary-700' : 'text-gray-500'
    }`

  return (
    <nav
      className="md:hidden fixed inset-x-0 bottom-0 z-[60] border-t border-gray-200 bg-white/95 backdrop-blur-md"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="Основная навигация"
    >
      <div className="flex items-stretch h-14">
        <Link href="/" className={itemClass(isHome)} aria-current={isHome ? 'page' : undefined}>
          <Home className="w-5 h-5" aria-hidden="true" />
          <span>Главная</span>
        </Link>

        <Link
          href="/catalog"
          className={itemClass(isCatalog)}
          aria-current={isCatalog ? 'page' : undefined}
        >
          <LayoutGrid className="w-5 h-5" aria-hidden="true" />
          <span>Каталог</span>
        </Link>

        <button
          type="button"
          onClick={toggleCart}
          className={itemClass(false)}
          aria-label={totalItems > 0 ? `Корзина, ${totalItems} товаров` : 'Корзина'}
        >
          <span className="relative">
            <ShoppingCart className="w-5 h-5" aria-hidden="true" />
            {totalItems > 0 && (
              <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {totalItems > 99 ? '99+' : totalItems}
              </span>
            )}
          </span>
          <span>Корзина</span>
        </button>

        <button
          type="button"
          onClick={() => openAssistant(true)}
          className={itemClass(false)}
          aria-label="Связаться с нами"
        >
          <MessageCircle className="w-5 h-5" aria-hidden="true" />
          <span>Связаться</span>
        </button>
      </div>
    </nav>
  )
}
