'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import ProductCard from '@/components/ProductCard'
import RequestForm from '@/components/RequestForm'
import CashRegisterComparison from '@/components/seo/CashRegisterComparison'
import GeoDefinition from '@/components/seo/GeoDefinition'
import CatalogOrderPanel from '@/components/catalog/CatalogOrderPanel'
import { Product } from '@/data/products'
import { CatalogPageConfig } from '@/lib/catalog-pages'
import { getGeoDefinition } from '@/lib/seo/geo-definitions'
import { collapseProductsForCatalog } from '@/lib/product-variants'
import { sortNewProductsFirst } from '@/lib/product-new'

type CategoryProductsClientProps = {
  config: CatalogPageConfig
  initialProducts: Product[]
}

export default function CategoryProductsClient({
  config,
  initialProducts,
}: CategoryProductsClientProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [showForm, setShowForm] = useState(false)

  const filteredProducts = initialProducts.filter((product) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      product.name.toLowerCase().includes(query) ||
      product.description.toLowerCase().includes(query)
    )
  })

  const catalogProducts = sortNewProductsFirst(collapseProductsForCatalog(filteredProducts))

  const geo = config.geoRouteKey ? getGeoDefinition(config.geoRouteKey) : undefined

  return (
    <div className="min-h-screen pt-20 pb-20 bg-gradient-to-br from-white via-primary-50/30 to-primary-100/30">
      <section className="relative py-20 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10"></div>
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-4xl mx-auto"
          >
            <h1 className="text-5xl md:text-6xl font-extrabold mb-6">{config.title}</h1>
            {geo && (
              <GeoDefinition
                term={geo.term}
                definition={geo.definition}
                className="mb-6"
              />
            )}
            <p className="text-xl text-primary-100 mb-8">{config.subtitle}</p>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 mb-6">
              <p className="text-sm text-primary-100">
                ⚠️ Цены в каталоге не являются окончательными и могут меняться в зависимости от
                курса доллара
              </p>
              <p className="text-sm text-primary-100 mt-2">
                📞 Наши менеджеры подберут для Вас лучшее предложение по телефону{' '}
                <a href="tel:+74232799759" className="font-bold underline">
                  +7 (423) 2-799-759
                </a>
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {config.variant === 'onlainkassy' && <CashRegisterComparison />}

      <section className="container mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder={config.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>

        {catalogProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl mx-auto">
            {catalogProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={() => {
                  setSelectedProduct(product)
                  setShowForm(true)
                }}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl shadow-xl">
            <p className="text-gray-600 text-lg">Товары не найдены</p>
          </div>
        )}
      </section>

      <CatalogOrderPanel />

      {showForm && selectedProduct && (
        <RequestForm
          product={selectedProduct}
          onClose={() => {
            setShowForm(false)
            setSelectedProduct(null)
          }}
        />
      )}
    </div>
  )
}
