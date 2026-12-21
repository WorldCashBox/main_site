'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  ShoppingCart,
  ArrowLeft,
  Check,
  Star,
  Package,
  Truck,
  Shield,
  ChevronDown,
} from 'lucide-react'
import { Product } from '@/data/products'
import type { Category } from '@/lib/categories-types'
import { useCart } from '@/contexts/CartContext'
import { useToast } from '@/contexts/ToastContext'
import RequestForm from '@/components/RequestForm'
import { trackProductDetail } from '@/lib/yandex-metrika'
import { variantDisplayTitle } from '@/lib/product-variants'
import ProductImage from '@/components/ProductImage'

const categoryIcons: Record<string, string> = {
  equipment: '',
  software: '',
  consumables: '',
  video: '',
  services: '',
}

const VISIBLE_VARIANTS = 3

type ProductPageClientProps = {
  product: Product
  variants?: Product[]
  categories?: Category[]
}

export default function ProductPageClient({
  product,
  variants = [],
  categories = [],
}: ProductPageClientProps) {
  const router = useRouter()
  const [selected, setSelected] = useState(product)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [showAllVariants, setShowAllVariants] = useState(false)
  const { addToCart } = useCart()
  const { showToast } = useToast()

  const siblingVariants = useMemo(() => {
    if (variants.length > 1) return variants
    return []
  }, [variants])

  const visibleVariants = showAllVariants
    ? siblingVariants
    : siblingVariants.slice(0, VISIBLE_VARIANTS)

  const handleAddToCart = () => {
    addToCart(selected, 1, (message) => {
      showToast(message, 3000)
    })
  }

  useEffect(() => {
    setSelected(product)
    setSelectedImageIndex(0)
    setShowAllVariants(false)
  }, [product])

  useEffect(() => {
    trackProductDetail(selected)
  }, [selected])

  const handleOrder = () => {
    setShowForm(true)
  }

  const handleSelectVariant = (variant: Product) => {
    if (variant.id === selected.id) return
    setSelected(variant)
    setSelectedImageIndex(0)
    // Меняем URL без навигации Next (без перезагрузки RSC)
    window.history.replaceState(null, '', `/products/${variant.id}`)
  }

  const allImages = (() => {
    const images: string[] = []
    if (selected.image) {
      images.push(selected.image)
    }
    if (selected.images && selected.images.length > 0) {
      selected.images.forEach((img) => {
        if (img && !images.includes(img)) {
          images.push(img)
        }
      })
    }
    return images
  })()

  const currentImage = allImages[selectedImageIndex] || allImages[0] || ''
  const category = categories.find((c) => c.id === selected.category)

  return (
    <div className="min-h-screen pt-20 bg-gradient-to-br from-white via-primary-50/30 to-primary-100/30">
      <div className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex items-center space-x-2 text-sm text-gray-600"
        >
          <Link href="/" className="hover:text-primary-600 transition">
            Главная
          </Link>
          <span>/</span>
          <Link href="/catalog" className="hover:text-primary-600 transition">
            Каталог
          </Link>
          {category && (
            <>
              <span>/</span>
              <span className="text-gray-900">{category.name}</span>
            </>
          )}
          <span>/</span>
          <span className="text-gray-900 font-semibold">{selected.name}</span>
        </motion.div>

        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => router.back()}
          className="mb-6 flex items-center space-x-2 text-primary-600 hover:text-primary-700 font-semibold transition"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Назад</span>
        </motion.button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-4"
          >
            <div className="relative aspect-square bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
              {currentImage ? (
                <ProductImage
                  src={currentImage}
                  alt={selected.name}
                  className="w-full h-full object-contain p-4"
                  loading="eager"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-9xl opacity-20">
                  {categoryIcons[selected.category] || '📦'}
                </div>
              )}
            </div>

            {allImages.length > 0 && (
              <div>
                <p className="text-sm text-gray-600 mb-3">
                  Всего изображений: {allImages.length}
                </p>
                <div className="flex space-x-4 overflow-x-auto pb-2">
                  {allImages.map((img, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden border-2 transition ${
                        selectedImageIndex === index
                          ? 'border-primary-600 ring-2 ring-primary-200 scale-105'
                          : 'border-gray-200 hover:border-primary-300 hover:scale-105'
                      }`}
                    >
                      <ProductImage
                        src={img}
                        alt={`${selected.name} - вид ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-6"
          >
            {category && (
              <div className="flex items-center space-x-2">
                <span className="text-2xl">{category.icon}</span>
                <span className="text-primary-600 font-semibold">{category.name}</span>
              </div>
            )}

            <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 text-balance">
              {selected.name}
            </h1>

            {siblingVariants.length > 1 && (
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-gray-900">Выберите вариант</h2>
                <div
                  className="rounded-2xl border border-gray-200 bg-white overflow-hidden divide-y divide-gray-100"
                  role="radiogroup"
                  aria-label="Варианты товара"
                >
                  {visibleVariants.map((variant) => {
                    const isSelected = variant.id === selected.id
                    const subtitleParts = [
                      variant.sbisId ? String(variant.sbisId) : null,
                      variant.variantLabel && variant.variantLabel !== variant.name
                        ? variant.name
                        : null,
                    ].filter(Boolean)

                    return (
                      <button
                        key={variant.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelectVariant(variant)}
                        className={`w-full text-left px-4 py-3.5 flex gap-3 items-start transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-600 ${
                          isSelected
                            ? 'bg-primary-50/70'
                            : 'hover:bg-gray-50'
                        }`}
                      >
                        <span
                          className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            isSelected
                              ? 'border-primary-600'
                              : 'border-gray-300'
                          }`}
                          aria-hidden
                        >
                          {isSelected && (
                            <span className="h-2.5 w-2.5 rounded-full bg-primary-600" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-gray-900 text-pretty">
                            {variantDisplayTitle(variant)}
                          </span>
                          {subtitleParts.length > 0 && (
                            <span className="mt-0.5 block text-sm text-gray-500">
                              {subtitleParts.join(', ')}
                            </span>
                          )}
                          {variant.price !== undefined && (
                            <span className="mt-1.5 block text-base font-bold tabular-nums text-gray-900">
                              {variant.price.toLocaleString('ru-RU')} ₽
                            </span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
                {siblingVariants.length > VISIBLE_VARIANTS && !showAllVariants && (
                  <button
                    type="button"
                    onClick={() => setShowAllVariants(true)}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:text-primary-800"
                  >
                    Все варианты ({siblingVariants.length})
                    <ChevronDown className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            <div className="space-y-4">
              {selected.price !== undefined && (
                <div className="text-5xl font-extrabold bg-gradient-to-r from-primary-600 to-primary-500 bg-clip-text text-transparent tabular-nums">
                  {selected.id === 'bitrix24' ? 'От ' : ''}
                  {selected.price.toLocaleString('ru-RU')} ₽
                </div>
              )}

              {selected.category !== 'services' && selected.inStock !== undefined && (
                <div className="flex items-center space-x-4">
                  <div
                    className={`px-4 py-2 rounded-xl font-semibold text-lg ${
                      selected.inStock
                        ? 'bg-primary-50 text-primary-800 border-2 border-primary-200'
                        : 'bg-gray-100 text-gray-700 border-2 border-gray-200'
                    }`}
                  >
                    {selected.inStock ? (
                      <span className="flex items-center space-x-2">
                        <Check className="w-5 h-5" />
                        <span>
                          {selected.stock !== undefined && selected.stock > 0
                            ? `В наличии: ${selected.stock} шт.`
                            : 'В наличии'}
                        </span>
                      </span>
                    ) : (
                      <span>Под заказ</span>
                    )}
                  </div>

                  {selected.stockUpdatedAt && (
                    <span className="text-sm text-gray-500">
                      Обновлено:{' '}
                      {new Date(selected.stockUpdatedAt).toLocaleDateString('ru-RU', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="prose max-w-none">
              <p className="text-lg text-gray-700 leading-relaxed text-pretty">
                {selected.id === 'bitrix24' ? (
                  <>
                    CRM система для управления бизнесом.{' '}
                    <a
                      href="https://digital.worldcashbox.ru"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary-600 hover:text-primary-700 underline font-semibold"
                    >
                      Подробнее на digital.worldcashbox.ru
                    </a>
                  </>
                ) : (
                  selected.description
                )}
              </p>
            </div>

            {selected.features && selected.features.length > 0 && (
              <div className="bg-primary-50 rounded-2xl p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Особенности</h2>
                <ul className="space-y-3">
                  {selected.features.map((feature, index) => (
                    <motion.li
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 + index * 0.1 }}
                      className="flex items-start space-x-3"
                    >
                      <Check className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">{feature}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}

            {selected.specifications && Object.keys(selected.specifications).length > 0 && (
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Характеристики</h2>
                <dl className="space-y-3">
                  {Object.entries(selected.specifications).map(([key, value], index) => (
                    <motion.div
                      key={key}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 + index * 0.05 }}
                      className="flex flex-col sm:flex-row sm:items-center border-b border-gray-100 pb-3 last:border-0 last:pb-0"
                    >
                      <dt className="font-semibold text-gray-700 sm:w-1/3 mb-1 sm:mb-0">
                        {key}:
                      </dt>
                      <dd className="text-gray-600 sm:w-2/3">{value}</dd>
                    </motion.div>
                  ))}
                </dl>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200 text-center">
                <Package className="w-8 h-8 text-primary-600 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-700">Оригинальная продукция</p>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200 text-center">
                <Truck className="w-8 h-8 text-primary-600 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-700">Быстрая доставка</p>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200 text-center">
                <Shield className="w-8 h-8 text-primary-600 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-700">Гарантия качества</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleOrder}
                className="flex-1 bg-gradient-to-r from-primary-600 to-primary-500 text-white py-4 rounded-xl font-bold text-lg hover:shadow-xl transition-all flex items-center justify-center space-x-2"
              >
                <span>Заказать</span>
                <Star className="w-5 h-5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleAddToCart}
                className="px-6 bg-white border-2 border-primary-600 text-primary-600 py-4 rounded-xl font-bold hover:bg-primary-50 transition-all flex items-center justify-center space-x-2 shadow-lg"
              >
                <ShoppingCart className="w-5 h-5" />
                <span>В корзину</span>
              </motion.button>
            </div>
          </motion.div>
        </div>
      </div>

      {showForm && (
        <RequestForm product={selected} onClose={() => setShowForm(false)} />
      )}
    </div>
  )
}
