'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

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

  useEffect(() => {
    const loadPromotions = async () => {
      try {
        const response = await fetch('/api/promotions')
        if (response.ok) {
          const data = await response.json()
          setPromotions((data.promotions || []).slice(0, 3))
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

  const gradients = [
    'from-orange-500 to-red-500',
    'from-primary-500 to-primary-600',
    'from-primary-600 to-primary-500',
  ]

  return (
    <section className="py-10 md:py-20 bg-gradient-to-br from-white via-primary-50/20 to-primary-100/20 relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-10"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary-300 rounded-full mix-blend-multiply filter blur-3xl opacity-10"></div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col md:flex-row items-center justify-between mb-16">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="text-center md:text-left mb-6 md:mb-0"
          >
            <motion.span
              initial={{ scale: 0, rotate: -180 }}
              whileInView={{ scale: 1, rotate: 0 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', delay: 0.2 }}
              className="text-6xl inline-block mb-4"
            >
              📰
            </motion.span>
            <h2 className="text-4xl md:text-6xl font-extrabold text-gray-900 mb-4">
              <span className="bg-gradient-to-r from-primary-600 to-primary-500 bg-clip-text text-transparent">
                Акции
              </span>
            </h2>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <Link
              href="/promotions"
              className="group inline-flex items-center space-x-2 bg-gradient-to-r from-primary-600 to-primary-500 text-white px-6 py-3 rounded-xl font-bold hover:shadow-xl transition-all hover:scale-105"
            >
              <span>Все акции</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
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
              transition={{ delay: index * 0.15, type: 'spring' }}
              whileHover={{ y: -10, scale: 1.02 }}
              className="group relative bg-white rounded-2xl p-8 border-2 border-gray-100 hover:border-transparent shadow-lg hover:shadow-2xl transition-all overflow-hidden"
            >
              <div
                className={`absolute top-0 left-0 right-0 h-2 bg-gradient-to-r ${gradients[index % gradients.length]} opacity-0 group-hover:opacity-100 transition-opacity`}
              ></div>

              <motion.div
                whileHover={{ scale: 1.1 }}
                className={`inline-block mb-4 px-4 py-2 bg-gradient-to-r ${gradients[index % gradients.length]} text-white rounded-full text-sm font-bold shadow-md`}
              >
                {item.badge || 'Акция'}
              </motion.div>

              <h3 className="text-xl md:text-2xl font-extrabold text-gray-900 mb-4 group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:from-primary-600 group-hover:to-primary-500 group-hover:bg-clip-text transition-all leading-tight">
                {item.title}
              </h3>

              {item.description && (
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{item.description}</p>
              )}

              <div className="flex items-center space-x-2 text-sm text-gray-500">
                <span>📅</span>
                <span>
                  {new Date(item.date).toLocaleDateString('ru-RU', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>

              <div
                className={`absolute bottom-0 right-0 w-32 h-32 bg-gradient-to-tl ${gradients[index % gradients.length]} opacity-0 group-hover:opacity-5 rounded-tl-full transition-opacity`}
              ></div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
