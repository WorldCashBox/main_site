'use client'

import { checkOrder } from '@/lib/check-order'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ShoppingCart, Plus, Minus, Trash2 } from 'lucide-react'
import { useCart, CartItem } from '@/contexts/CartContext'
import RequestForm from './RequestForm'
import { trackOrderStart } from '@/lib/yandex-metrika'
import ProductImage from '@/components/ProductImage'

export default function Cart() {
  const { items, removeFromCart, updateQuantity, totalItems, totalPrice, isOpen, closeCart, clearCart } =
    useCart()
  const [showOrderForm, setShowOrderForm] = useState(false)
  const [orderItems, setOrderItems] = useState<CartItem[]>([])

  const [checking, setChecking] = useState(false)
  const [notice, setNotice] = useState('')
  const handleOrder = async () => {
    setChecking(true)
    setNotice('')
    try {
      await checkOrder(items)
    } catch (error) {
      setNotice((error as Error).message || 'Не удалось проверить наличие. Попробуйте ещё раз.')
      return
    } finally { setChecking(false) }
    trackOrderStart(items)
    setOrderItems(items.map(item => ({ ...item, product: { ...item.product } })))
    setShowOrderForm(true)
    closeCart()
  }

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 bg-black/50 z-[80] flex items-end sm:items-center justify-center sm:p-4">
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-w-2xl w-full max-h-[min(92dvh,900px)] sm:max-h-[90vh] flex flex-col"
              style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
            >
              <div className="flex items-center justify-between px-4 py-4 sm:p-6 border-b shrink-0">
                <div className="flex items-center space-x-3 min-w-0">
                  <ShoppingCart className="w-6 h-6 text-primary-600 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">
                    Корзина {totalItems > 0 && `(${totalItems})`}
                  </h2>
                </div>
                <button
                  onClick={closeCart}
                  className="min-h-11 min-w-11 flex items-center justify-center text-gray-400 hover:text-gray-600 transition rounded-lg"
                  aria-label="Закрыть корзину"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4 sm:p-6 min-h-0">
                {items.length === 0 ? (
                  <div className="text-center py-12">
                    <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">Корзина пуста</p>
                    <p className="text-sm text-gray-400 mt-2">
                      Добавьте товары из каталога, чтобы оформить заказ
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {items.map((item) => (
                      <motion.div
                        key={item.product.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex flex-col gap-3 p-3 sm:p-4 bg-gray-50 rounded-xl sm:flex-row sm:items-center sm:space-x-4 sm:gap-0"
                      >
                        <div className="flex items-start gap-3 min-w-0 sm:contents">
                          <div className="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-lg flex items-center justify-center overflow-hidden">
                            {item.product.image ? (
                              <ProductImage
                                src={item.product.image}
                                alt={item.product.name}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <ShoppingCart className="w-8 h-8 text-primary-600" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 line-clamp-2 sm:truncate">
                              {item.product.name}
                            </h3>
                            <p className="text-sm text-gray-500 line-clamp-1 hidden sm:block">
                              {item.product.description}
                            </p>
                            <p className="text-base sm:text-lg font-bold text-primary-600 mt-1 tabular-nums">
                              {item.product.price
                                ? `${(item.product.price * item.quantity).toLocaleString('ru-RU')} ₽`
                                : 'Цена по запросу'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 pl-0 sm:pl-0">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                              className="min-h-11 min-w-11 flex items-center justify-center rounded-lg bg-gray-200 hover:bg-gray-300 transition"
                              aria-label="Уменьшить количество"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-10 text-center font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                              className="min-h-11 min-w-11 flex items-center justify-center rounded-lg bg-gray-200 hover:bg-gray-300 transition"
                              aria-label="Увеличить количество"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.product.id)}
                            className="min-h-11 min-w-11 flex items-center justify-center rounded-lg bg-red-100 hover:bg-red-200 text-red-600 transition"
                            aria-label="Удалить товар"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {items.length > 0 && (
                <div className="border-t px-4 py-4 sm:p-6 space-y-3 sm:space-y-4 shrink-0 bg-white sticky bottom-0">
                  <div className="flex items-center justify-between text-lg sm:text-xl font-bold">
                    <span>Итого:</span>
                    <span className="text-primary-600 tabular-nums">
                      {totalPrice.toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                  {notice && <p role="alert" className="text-sm text-red-700">{notice}</p>}
                  <div className="flex gap-3">
                    <button
                      onClick={clearCart}
                      className="flex-1 min-h-12 px-4 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition"
                    >
                      Очистить
                    </button>
                    <button
                      disabled={checking}
                      onClick={handleOrder}
                      className="flex-[1.4] min-h-12 bg-gradient-to-r from-primary-600 to-primary-500 text-white px-4 sm:px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition"
                    >
                      Оформить заказ
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {showOrderForm && (
        <RequestForm
          cartItems={orderItems}
          onClose={() => {
            setShowOrderForm(false)
            setOrderItems([])
          }}
          onSuccess={() => {
            clearCart()
          }}
        />
      )}
    </>
  )
}
