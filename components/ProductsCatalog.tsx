'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { Product } from '@/data/products'
import type { Category } from '@/lib/categories-types'
import ProductCard from './ProductCard'
import RequestForm from './RequestForm'
import EquipmentSubcategoryGrid from '@/components/catalog/EquipmentSubcategoryGrid'
import { collapseProductsForCatalog } from '@/lib/product-variants'
import { isNewProduct } from '@/lib/product-new'

interface ProductsCatalogProps {
  showAll?: boolean
  initialProducts?: Product[]
  categories?: Category[]
}

export default function ProductsCatalog({
  showAll = false,
  initialProducts,
  categories: initialCategories,
}: ProductsCatalogProps = {}) {
  const [products, setProducts] = useState<Product[]>(initialProducts ?? [])
  const [categories, setCategories] = useState<Category[]>(initialCategories ?? [])
  const [loading, setLoading] = useState(initialProducts === undefined)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [onlyNew, setOnlyNew] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    if (initialCategories) setCategories(initialCategories)
  }, [initialCategories])

  useEffect(() => {
    let cancelled = false

    const loadProductsData = async () => {
      try {
        const { loadProducts } = await import('@/lib/products')
        const productsData = await loadProducts()
        if (!cancelled) setProducts(productsData)
      } catch (error) {
        console.error('Error loading products:', error)
        if (!cancelled && initialProducts === undefined) setProducts([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadProductsData()
    return () => {
      cancelled = true
    }
  }, [initialProducts])

  useEffect(() => {
    if (initialCategories !== undefined) return
    let cancelled = false
    const loadCategories = async () => {
      try {
        const response = await fetch('/api/categories', { cache: 'no-store' })
        if (!response.ok) return
        const data = await response.json()
        if (!cancelled && Array.isArray(data.categories)) {
          setCategories(data.categories)
        }
      } catch (error) {
        console.error('Error loading categories:', error)
      }
    }
    void loadCategories()
    return () => {
      cancelled = true
    }
  }, [initialCategories])

  const filteredProducts = products.filter((product) => {
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory
    const matchesSearch =
      (product.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (product.description?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    const matchesNew = !onlyNew || isNewProduct(product)
    return matchesCategory && matchesSearch && matchesNew
  })

  const catalogProducts = collapseProductsForCatalog(filteredProducts, selectedCategory !== 'all' ? 'categoryRank' : showAll ? undefined : 'homeRank')

  // Товары для отображения - показываем все сразу
  const displayedProducts = showAll 
    ? catalogProducts
    : catalogProducts.slice(0, 8)

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product)
    setShowForm(true)
  }

  return (
    <section id="catalog" className="py-10 md:py-20 bg-gradient-to-br from-gray-50 via-primary-50 to-primary-100 relative overflow-x-clip">
      {/* Декоративные элементы */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute top-0 left-0 w-96 h-96 bg-primary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-primary-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
      </div>
      
      <div className="relative z-10">
        <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-8 md:mb-12"
        >
          <motion.div
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", delay: 0.2 }}
            className="inline-block mb-4"
          >
            <span className="text-6xl"></span>
          </motion.div>
          <h2 className="text-4xl md:text-6xl font-extrabold text-gray-900 mb-4 bg-gradient-to-r from-primary-600 to-primary-500 bg-clip-text text-transparent">
            Каталог товаров
          </h2>
          <p className="text-xl md:text-2xl text-gray-600">
            Современное оборудование и программное обеспечение
          </p>
        </motion.div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-4">
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Поиск товаров..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 justify-start md:flex-wrap md:justify-center md:overflow-visible md:gap-3">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 px-5 py-2.5 md:px-6 md:py-2 rounded-lg font-semibold transition ${
                selectedCategory === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              Все товары
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`shrink-0 px-5 py-2.5 md:px-6 md:py-2 rounded-lg font-semibold transition flex items-center space-x-2 ${
                  selectedCategory === category.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span>{category.icon}</span>
                <span>{category.name}</span>
              </button>
            ))}
            <button
              onClick={() => setOnlyNew((value) => !value)}
              className={`shrink-0 px-5 py-2.5 md:px-6 md:py-2 rounded-lg font-semibold transition ${
                onlyNew
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              Новые
            </button>
          </div>

          {selectedCategory === 'equipment' && (
            <EquipmentSubcategoryGrid className="max-w-5xl mx-auto" />
          )}
        </div>
        </div>

        {/* Products: horizontal scroll on home (mobile), grid on md+ / full catalog */}
        {loading ? (
          <div className="container mx-auto px-4 text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Загрузка товаров...</p>
          </div>
        ) : !showAll ? (
          <>
            <div className="md:hidden">
              <div
                className="home-catalog-carousel flex gap-3 overflow-x-auto px-4 pb-4 snap-x snap-mandatory scroll-smooth"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                {displayedProducts.map((product) => (
                  <div
                    key={product.id}
                    className="home-catalog-carousel-item w-[min(280px,82vw)] shrink-0 snap-start"
                  >
                    <ProductCard
                      product={product}
                      onSelect={() => handleProductSelect(product)}
                    />
                  </div>
                ))}
                {/* End spacer so the last card isn't clipped at the edge */}
                <div className="w-1 shrink-0" aria-hidden="true" />
              </div>
            </div>
            <div className="hidden md:grid grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl mx-auto px-4">
              {displayedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={() => handleProductSelect(product)}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl mx-auto">
              {displayedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={() => handleProductSelect(product)}
                />
              ))}
            </div>
          </div>
        )}

        <div className="container mx-auto px-4">
        {/* Open full catalog — home only */}
        {!showAll && catalogProducts.length > 8 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mt-8 md:mt-12"
          >
            <Link
              href="/catalog"
              className="inline-block bg-gradient-to-r from-primary-600 to-primary-500 text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-2xl hover:shadow-3xl transition"
            >
              Открыть каталог →
            </Link>
          </motion.div>
        )}

        {catalogProducts.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">Товары не найдены</p>
          </div>
        )}
        </div>
      </div>

      {/* Request Form Modal */}
      {showForm && selectedProduct && (
        <RequestForm
          product={selectedProduct}
          onClose={() => {
            setShowForm(false)
            setSelectedProduct(null)
          }}
        />
      )}
    </section>
  )
}

