'use client'

import { motion } from 'framer-motion'
import { ShoppingCart } from 'lucide-react'
import { useCart } from '@/contexts/CartContext'

/** Плавающая кнопка корзины на страницах каталога — тот же заказ, что и в шапке. */
export default function CatalogOrderPanel() {
  const { openCart, totalItems, isOpen } = useCart()

  if (isOpen) return null

  return (
    <motion.button
      type="button"
      onClick={openCart}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.96 }}
      className="fixed bottom-4 left-4 z-40 flex items-center justify-center gap-2 min-h-12 min-w-12 rounded-full bg-primary-600 p-3 text-white font-semibold shadow-2xl hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 md:bottom-8 md:left-8 md:min-w-0 md:px-5 md:py-3"
      aria-label={
        totalItems > 0
          ? `Открыть корзину, ${totalItems} товаров`
          : 'Открыть корзину'
      }
    >
      <span className="relative">
        <ShoppingCart className="w-5 h-5 shrink-0" aria-hidden="true" />
        {totalItems > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center tabular-nums">
            {totalItems > 99 ? '99+' : totalItems}
          </span>
        )}
      </span>
      <span className="hidden md:inline">{totalItems > 0 ? 'Оформить заказ' : 'Корзина'}</span>
    </motion.button>
  )
}
