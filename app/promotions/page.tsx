'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Calendar, ArrowRight, Tag, Clock } from 'lucide-react'
import RequestForm from '@/components/RequestForm'
import type { Product } from '@/data/products'

interface Promotion {
  id: number
  title: string
  description: string
  date: string
  validUntil: string
  badge?: string
  image: string
  productName?: string
}

function parseValidUntil(validUntil: string): Date {
  // End of local day so "YYYY-MM-DD" stays active that day
  const d = new Date(`${validUntil}T23:59:59`)
  return Number.isNaN(d.getTime()) ? new Date(0) : d
}

function findProductForPromotion(products: Product[], promotion: Promotion): Product | undefined {
  const needle = (promotion.productName || '').trim().toLowerCase()
  if (!needle) return undefined
  return products.find((p) => {
    const name = (p?.name || '').toLowerCase()
    if (!name) return false
    return name.includes(needle) || needle.includes(name)
  })
}

export default function PromotionsPage() {
  const [showForm, setShowForm] = useState(false)
  const [selectedPromotion, setSelectedPromotion] = useState<Promotion | null>(null)
  const [promotions, setPromotions] = useState<Promotion[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loadError, setLoadError] = useState(false)

  const openPromoForm = useCallback((promotion: Promotion) => {
    setSelectedPromotion(promotion)
    setShowForm(true)
  }, [])

  useEffect(() => {
    const loadProductsData = async () => {
      try {
        const { loadProducts } = await import('@/lib/products')
        const productsData = await loadProducts()
        setProducts(Array.isArray(productsData) ? productsData : [])
      } catch (error) {
        console.error('Error loading products:', error)
        setProducts([])
      }
    }
    loadProductsData()

    const loadPromotions = async () => {
      try {
        const response = await fetch('/api/promotions')
        if (!response.ok) {
          setLoadError(true)
          return
        }
        const data = await response.json()
        if (data.promotions && data.promotions.length > 0) {
          setPromotions(data.promotions)
        } else {
          setPromotions([])
        }
      } catch (error) {
        console.error('Error loading promotions:', error)
        setLoadError(true)
      }
    }
    loadPromotions()
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || promotions.length === 0) return
    const hash = window.location.hash
    if (!hash.startsWith('#promo-')) return
    const id = Number(hash.replace('#promo-', ''))
    if (!Number.isFinite(id)) return
    const el = document.getElementById(`promo-${id}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [promotions])

  const formatDate = (dateString: string) => {
    const date = new Date(`${dateString}T12:00:00`)
    if (Number.isNaN(date.getTime())) return dateString
    return date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  const getDaysRemaining = (validUntil: string) => {
    const until = parseValidUntil(validUntil)
    const diff = Math.ceil((until.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    return diff > 0 ? diff : 0
  }

  const isActive = (validUntil: string) => parseValidUntil(validUntil) >= new Date()

  return (
    <>
      <div className="min-h-screen pt-20 pb-20 bg-gradient-to-br from-white via-primary-50/30 to-primary-100/30">
        <section className="relative py-20 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white overflow-hidden">
          <div className="absolute inset-0 opacity-10" aria-hidden />
          <div className="container mx-auto px-4 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center max-w-4xl mx-auto"
            >
              <h1 className="text-5xl md:text-6xl font-bold mb-6 text-balance">
                Акции и <span className="text-primary-300">специальные предложения</span>
              </h1>
              <p className="text-xl md:text-2xl text-primary-100">
                Выгодные условия на оборудование и услуги
              </p>
            </motion.div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-16">
          {loadError && (
            <p className="text-center text-red-600 mb-8">
              Не удалось загрузить акции. Обновите страницу или позвоните{' '}
              <a href="tel:+74232799759" className="underline font-semibold">
                +7 (423) 2-799-759
              </a>
              .
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {promotions.map((promo, index) => {
              const daysRemaining = getDaysRemaining(promo.validUntil)
              const active = isActive(promo.validUntil)

              return (
                <motion.div
                  key={promo.id}
                  id={`promo-${promo.id}`}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="group relative bg-white rounded-2xl shadow-xl overflow-hidden border-2 border-gray-100 hover:border-primary-300 transition-all scroll-mt-28"
                >
                  <div className="relative h-64 overflow-hidden bg-gray-100">
                    {promo.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={promo.image}
                        alt={promo.title}
                        className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement
                          target.style.display = 'none'
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-400 to-primary-600 text-white text-lg font-bold">
                        Акция
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent pointer-events-none" />

                    {promo.badge && (
                      <div className="absolute top-4 right-4 bg-primary-600 text-white px-4 py-2 rounded-full font-bold text-sm shadow-lg flex items-center space-x-1 z-10">
                        <Tag className="w-4 h-4" aria-hidden />
                        <span>{promo.badge}</span>
                      </div>
                    )}

                    <div className="absolute bottom-0 left-0 right-0 p-6 text-white z-10">
                      <h2 className="text-2xl font-bold mb-2 leading-tight text-balance">{promo.title}</h2>
                    </div>
                  </div>

                  <div className="p-6 space-y-4">
                    <p className="text-gray-700 leading-relaxed text-pretty">{promo.description}</p>

                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-primary-50 to-primary-100 rounded-xl">
                      <div className="flex items-center space-x-2 text-gray-700">
                        <Calendar className="w-5 h-5 text-primary-600" aria-hidden />
                        <div className="text-sm">
                          <p className="font-semibold text-gray-900">Действует до:</p>
                          <p className={active ? 'text-green-600 font-bold' : 'text-red-600'}>
                            {formatDate(promo.validUntil)}
                          </p>
                        </div>
                      </div>
                      {active && daysRemaining > 0 && (
                        <div className="flex items-center space-x-1 text-primary-600 font-bold">
                          <Clock className="w-4 h-4" aria-hidden />
                          <span className="text-sm tabular-nums">{daysRemaining} дн.</span>
                        </div>
                      )}
                    </div>

                    {active ? (
                      <button
                        type="button"
                        onClick={() => openPromoForm(promo)}
                        className="w-full min-h-12 bg-gradient-to-r from-primary-600 to-primary-500 text-white py-4 rounded-xl font-bold hover:shadow-xl transition-all flex items-center justify-center space-x-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                      >
                        <span>Узнать подробнее</span>
                        <ArrowRight className="w-5 h-5" aria-hidden />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full min-h-12 bg-gray-300 text-gray-500 py-4 rounded-xl font-bold cursor-not-allowed"
                      >
                        Акция завершена
                      </button>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </div>

          {promotions.length === 0 && !loadError && (
            <div className="text-center py-16">
              <p className="text-gray-600 text-xl">Актуальные акции появятся здесь в ближайшее время</p>
            </div>
          )}
        </section>
      </div>

      {showForm && selectedPromotion && (
        <RequestForm
          product={findProductForPromotion(products, selectedPromotion)}
          businessType={`Акция: ${selectedPromotion.title}`}
          onClose={() => {
            setShowForm(false)
            setSelectedPromotion(null)
          }}
        />
      )}
    </>
  )
}
