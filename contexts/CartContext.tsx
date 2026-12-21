'use client'

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react'
import { availability } from '@/lib/availability'
import { Product } from '@/data/products'
import { trackAddToCart, trackRemoveFromCart, trackCartOpen } from '@/lib/yandex-metrika'

export interface CartItem {
  product: Product
  quantity: number
}

interface CartContextType {
  items: CartItem[]
  addToCart: (product: Product, quantity?: number, onAdd?: (message: string) => void) => void
  removeFromCart: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  totalItems: number
  totalPrice: number
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  toggleCart: () => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)

const CART_STORAGE_KEY = 'wcb-cart'

function readStoredCart(): CartItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item?.product?.id) && typeof item.quantity === 'number' && item.quantity > 0
    )
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setItems(readStoredCart())
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
    } catch {
      // ignore quota / private mode errors
    }
  }, [items, hydrated])

  const addToCart = useCallback((product: Product, quantity: number = 1, onAdd?: (message: string) => void) => {
    if (!availability(product).orderable) return
    setItems((prevItems) => {
      const existingItem = prevItems.find((item) => item.product.id === product.id)

      if (existingItem) {
        trackAddToCart(product, quantity)
        if (onAdd) {
          onAdd(`Товар "${product.name}" добавлен в корзину (всего: ${existingItem.quantity + quantity})`)
        }
        return prevItems.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        )
      }

      trackAddToCart(product, quantity)
      if (onAdd) {
        onAdd(`Товар "${product.name}" добавлен в корзину`)
      }
      return [...prevItems, { product, quantity }]
    })
  }, [])

  const removeFromCart = (productId: string) => {
    setItems((prevItems) => {
      const removed = prevItems.find((item) => item.product.id === productId)
      if (removed) {
        trackRemoveFromCart(removed.product, removed.quantity)
      }
      return prevItems.filter((item) => item.product.id !== productId)
    })
  }

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId)
      return
    }

    setItems((prevItems) =>
      prevItems.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    )
  }

  const clearCart = () => {
    setItems([])
  }

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)

  const totalPrice = items.reduce((sum, item) => {
    const price = item.product.price || 0
    return sum + price * item.quantity
  }, 0)

  const openCart = () => {
    setIsOpen(true)
    trackCartOpen()
  }
  const closeCart = () => setIsOpen(false)
  const toggleCart = () => {
    setIsOpen((prev) => {
      if (!prev) trackCartOpen()
      return !prev
    })
  }

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        isOpen,
        openCart,
        closeCart,
        toggleCart,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
