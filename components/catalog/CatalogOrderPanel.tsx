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
      className="hidden md:flex fixed bottom-8 left-8 z-40 items-center justify-center gap-2 min-h-12 rounded-full bg-primary-600 px-5 py-3 text-white font-semibold shadow-2xl hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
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
      <span>{totalItems > 0 ? 'Оформить заказ' : 'Корзина'}</span>
    </motion.button>
  )
}
