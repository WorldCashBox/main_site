'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ClipboardList, X } from 'lucide-react'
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
  const [isOpen, setIsOpen] = useState(false)
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const Heading = headingLevel

  useEffect(() => {
    if (!isOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)

    const firstInput = dialogRef.current?.querySelector<HTMLInputElement>('input')
    firstInput?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  const handleSubmit = (event: React.FormEvent) => {
    onSubmit(event)
    setIsOpen(false)
  }

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setIsOpen(true)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        className="fixed bottom-8 left-8 z-40 flex items-center gap-2 min-h-[48px] rounded-full bg-primary-600 px-5 py-3 text-white font-semibold shadow-2xl hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? titleId : undefined}
      >
        <ClipboardList className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>Оформить заказ</span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.button
              type="button"
              aria-label="Закрыть форму заказа"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              className="relative w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <Heading id={titleId} className="text-xl font-bold text-gray-900">
                  {title}
                </Heading>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2 -mr-2 -mt-1 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                  aria-label="Закрыть"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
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
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
