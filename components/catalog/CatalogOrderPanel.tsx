'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { formatPhoneNumber, getPhoneDigits } from '@/lib/phoneMask'

export type OrderFormData = {
  name: string
  email: string
  phone: string
}

type CatalogOrderPanelProps = {
  orderData: OrderFormData
  onOrderDataChange: (data: OrderFormData) => void
  onSubmit: (e: React.FormEvent) => void
  title?: string
  headingLevel?: 'h2' | 'h3'
}

export default function CatalogOrderPanel({
  orderData,
  onOrderDataChange,
  onSubmit,
  title = 'Ваш заказ',
  headingLevel = 'h2',
}: CatalogOrderPanelProps) {
  const formRef = useRef<HTMLDivElement>(null)
  const [formInView, setFormInView] = useState(true)
  const Heading = headingLevel

  useEffect(() => {
    const node = formRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => setFormInView(entry.isIntersecting),
      { threshold: 0.15, rootMargin: '-64px 0px 0px 0px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <div
        id="order-form"
        ref={formRef}
        className="bg-white rounded-2xl shadow-xl p-6 h-fit md:sticky md:top-24 scroll-mt-28"
      >
        <Heading className="text-xl font-bold text-gray-900 mb-4">{title}</Heading>
        <form onSubmit={onSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Имя"
            value={orderData.name}
            onChange={(e) => onOrderDataChange({ ...orderData, name: e.target.value })}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            autoComplete="name"
          />
          <input
            type="email"
            placeholder="E-mail"
            value={orderData.email}
            onChange={(e) => onOrderDataChange({ ...orderData, email: e.target.value })}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            autoComplete="email"
          />
          <input
            type="tel"
            placeholder="+7 (999) 123-45-67"
            value={orderData.phone}
            onChange={(e) =>
              onOrderDataChange({ ...orderData, phone: formatPhoneNumber(e.target.value) })
            }
            onBlur={(e) => {
              const digits = getPhoneDigits(e.target.value)
              if (digits.length >= 11) {
                onOrderDataChange({ ...orderData, phone: formatPhoneNumber(digits) })
              }
            }}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            maxLength={18}
            autoComplete="tel"
          />
          <motion.button
            type="submit"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full bg-gradient-to-r from-primary-600 to-primary-500 text-white py-3 rounded-xl font-bold hover:shadow-lg transition"
          >
            Оформить заказ
          </motion.button>
          <p className="text-xs text-gray-500 text-center">
            Нажимая кнопку «Оформить заказ» вы соглашаетесь с политикой в отношении обработки
            персональных данных
          </p>
        </form>
      </div>

      {!formInView && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none pb-[env(safe-area-inset-bottom)]">
          <div className="pointer-events-auto bg-gradient-to-t from-white via-white/95 to-transparent px-4 pt-6 pb-3 pr-24">
            <button
              type="button"
              onClick={scrollToForm}
              className="w-full min-h-[44px] bg-primary-600 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-primary-700 active:scale-[0.98] transition"
            >
              Оформить заказ
            </button>
          </div>
        </div>
      )}
    </>
  )
}
