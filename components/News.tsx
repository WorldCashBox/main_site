'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, Calendar, Tag } from 'lucide-react'
import RequestForm from '@/components/RequestForm'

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

export default function News() {
  const [promotions, setPromotions] = useState<Promotion[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPromo, setSelectedPromo] = useState<Promotion | null>(null)

  useEffect(() => {
    const loadPromotions = async () => {
      try {
        const response = await fetch('/api/promotions')
        if (response.ok) {
          const data = await response.json()
          const list = (data.promotions || []) as Promotion[]
          const active = list.filter((p) => {
            const until = new Date(`${p.validUntil}T23:59:59`)
            return !Number.isNaN(until.getTime()) && until >= new Date()
          })
          setPromotions((active.length > 0 ? active : list).slice(0, 3))
        }
      } catch (error) {
        console.error('Error loading promotions:', error)
      } finally {
        setLoading(false)
      }
    }
    loadPromotions()
  }, [])

  if (loading) return null
  if (promotions.length === 0) return null

  const accents = [
    'from-orange-500 to-red-500',
    'from-primary-500 to-primary-600',
    'from-primary-600 to-primary-500',
  ]

  return (
    <section
      className="py-10 md:py-20 bg-gradient-to-br from-white via-primary-50/20 to-primary-100/20 relative overflow-hidden"
      aria-labelledby="promotions-heading"
    >
      <div
        className="absolute top-0 left-1/4 w-96 h-96 bg-primary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-10 pointer-events-none"
        aria-hidden
      />
      <div
        className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary-300 rounded-full mix-blend-multiply filter blur-3xl opacity-10 pointer-events-none"
        aria-hidden
      />

      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col md:flex-row items-center justify-between mb-12 md:mb-16 gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="text-center md:text-left"
          >
            <p className="text-primary-600 font-semibold tracking-wide uppercase text-sm mb-3">
              Спецпредложения
            </p>
            <h2
              id="promotions-heading"
              className="text-4xl md:text-5xl font-extrabold text-gray-900 text-balance"
            >
              <span className="bg-gradient-to-r from-primary-600 to-primary-500 bg-clip-text text-transparent">
                Акции компании
              </span>
            </h2>
            <p className="text-gray-600 text-lg mt-3 max-w-xl text-pretty">
              Партнёрские предложения Эвотор и собственные условия WorldCashbox на
              кассы и услуги.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <Link
              href="/promotions"
              className="group inline-flex items-center space-x-2 bg-gradient-to-r from-primary-600 to-primary-500 text-white px-6 py-3 rounded-xl font-bold hover:shadow-xl transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              <span>Все акции</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" aria-hidden />
            </Link>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {promotions.map((item, index) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.12 }}
              className="group relative bg-white rounded-2xl border-2 border-gray-100 hover:border-primary-200 shadow-lg hover:shadow-2xl transition-all overflow-hidden flex flex-col"
            >
              <div
                className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${accents[index % accents.length]} pointer-events-none`}
                aria-hidden
              />

              <div className="p-8 flex flex-col flex-1">
                <span
                  className={`inline-flex self-start items-center gap-1.5 mb-4 px-3 py-1.5 bg-gradient-to-r ${accents[index % accents.length]} text-white rounded-lg text-xs font-bold`}
                >
                  <Tag className="w-3.5 h-3.5" aria-hidden />
                  {item.badge || 'Акция'}
                </span>

                <h3 className="text-xl md:text-2xl font-extrabold text-gray-900 mb-3 leading-tight text-balance">
                  {item.title}
                </h3>

                {item.description && (
                  <p className="text-gray-600 text-sm mb-5 line-clamp-3 text-pretty flex-1">
                    {item.description}
                  </p>
                )}

                <div className="flex items-center gap-2 text-sm text-gray-500 mb-5">
                  <Calendar className="w-4 h-4 shrink-0" aria-hidden />
                  <time dateTime={item.validUntil}>
                    до{' '}
                    {new Date(`${item.validUntil}T12:00:00`).toLocaleDateString('ru-RU', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </time>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 mt-auto">
                  <button
                    type="button"
                    onClick={() => setSelectedPromo(item)}
                    className="inline-flex flex-1 items-center justify-center gap-2 min-h-11 bg-gradient-to-r from-primary-600 to-primary-500 text-white px-4 py-3 rounded-xl font-bold hover:shadow-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                  >
                    Оставить заявку
                    <ArrowRight className="w-4 h-4" aria-hidden />
                  </button>
                  <Link
                    href={`/promotions#promo-${item.id}`}
                    className="inline-flex items-center justify-center min-h-11 px-4 py-3 rounded-xl font-semibold text-primary-700 border border-primary-200 hover:bg-primary-50 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                  >
                    Подробнее
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      {selectedPromo && (
        <RequestForm
          businessType={`Акция: ${selectedPromo.title}`}
          onClose={() => setSelectedPromo(null)}
        />
      )}
    </section>
  )
}
