'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Menu, X, ShoppingCart, Phone, MessageCircle } from 'lucide-react'
import { useAssistant } from '@/contexts/AssistantContext'
import { useCart } from '@/contexts/CartContext'
import { ECOSYSTEM_SITES } from '@/lib/ecosystem'
import { EQUIPMENT_SUBCATEGORIES } from '@/lib/equipment-subcategories'

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isCatalogOpen, setIsCatalogOpen] = useState(false)
  const [isBusinessOpen, setIsBusinessOpen] = useState(false)
  const [isEquipmentFlyoutOpen, setIsEquipmentFlyoutOpen] = useState(false)
  const [isMobileEquipmentOpen, setIsMobileEquipmentOpen] = useState(false)
  const [catalogTimeout, setCatalogTimeout] = useState<NodeJS.Timeout | null>(null)
  const [businessTimeout, setBusinessTimeout] = useState<NodeJS.Timeout | null>(null)
  const { openAssistant } = useAssistant()
  const { totalItems, toggleCart } = useCart()

  const handleCatalogMouseEnter = () => {
    if (catalogTimeout) {
      clearTimeout(catalogTimeout)
      setCatalogTimeout(null)
    }
    setIsCatalogOpen(true)
  }

  const handleCatalogMouseLeave = () => {
    const timeout = setTimeout(() => {
      setIsCatalogOpen(false)
      setIsEquipmentFlyoutOpen(false)
    }, 200)
    setCatalogTimeout(timeout)
  }

  const handleBusinessMouseEnter = () => {
    if (businessTimeout) {
      clearTimeout(businessTimeout)
      setBusinessTimeout(null)
    }
    setIsBusinessOpen(true)
  }

  const handleBusinessMouseLeave = () => {
    const timeout = setTimeout(() => {
      setIsBusinessOpen(false)
    }, 200)
    setBusinessTimeout(timeout)
  }

  const closeMobileMenu = () => {
    setIsMenuOpen(false)
    setIsMobileEquipmentOpen(false)
  }

  useEffect(() => {
    if (!isMenuOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMobileMenu()
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isMenuOpen])

  return (
    <header className="bg-white shadow-md sticky top-0 overflow-x-clip md:overflow-visible" style={{ zIndex: 1000, position: 'sticky' }}>
      <div className="container mx-auto px-4 relative" style={{ zIndex: 1001 }}>
        <div className="flex items-center justify-between gap-2 h-14 md:h-20 min-w-0">
          <Link href="/" className="flex items-center min-w-0 shrink" onClick={closeMobileMenu}>
            <div className="text-lg sm:text-xl md:text-2xl font-bold text-primary-600 truncate">
              World<span className="text-primary-800">Cashbox</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-6 relative" style={{ zIndex: 1003 }}>
            <Link href="/about" className="text-gray-700 hover:text-primary-600 transition">
              О нас
            </Link>
            <div
              className="relative"
              onMouseEnter={handleCatalogMouseEnter}
              onMouseLeave={handleCatalogMouseLeave}
            >
              <button
                className={`text-gray-700 hover:text-primary-600 transition-colors duration-200 flex items-center ${isCatalogOpen ? 'text-primary-600' : ''}`}
                onClick={() => setIsCatalogOpen(!isCatalogOpen)}
                aria-expanded={isCatalogOpen}
                aria-haspopup="true"
              >
                Каталог
                <svg className={`w-4 h-4 ml-1 transition-transform duration-200 ${isCatalogOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {isCatalogOpen && (
                <div
                  className="absolute top-full left-0 mt-2 bg-white rounded-lg shadow-2xl border border-gray-200 overflow-visible"
                  onMouseEnter={handleCatalogMouseEnter}
                  onMouseLeave={handleCatalogMouseLeave}
                  style={{
                    zIndex: 99999,
                    minWidth: '240px',
                    width: 'max-content',
                    padding: '0.5rem 0',
                  }}
                >
                  <div
                    className="relative"
                    onMouseEnter={() => setIsEquipmentFlyoutOpen(true)}
                    onMouseLeave={() => setIsEquipmentFlyoutOpen(false)}
                  >
                    <Link
                      href="/oborudovaniekatalog"
                      className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 whitespace-nowrap ${
                        isEquipmentFlyoutOpen
                          ? 'bg-primary-50 text-primary-600'
                          : 'text-gray-700 hover:bg-primary-50 hover:text-primary-600'
                      }`}
                      onClick={() => {
                        setIsCatalogOpen(false)
                        setIsEquipmentFlyoutOpen(false)
                      }}
                    >
                      <span>Оборудование</span>
                      <ChevronRight className="w-4 h-4 shrink-0 text-gray-400" aria-hidden="true" />
                    </Link>
                    {isEquipmentFlyoutOpen && (
                      <div
                        className="absolute top-0 left-full pl-1"
                        style={{ zIndex: 100000 }}
                      >
                        <div
                          className="bg-white rounded-lg shadow-2xl border border-gray-200 py-2"
                          style={{
                            minWidth: '260px',
                            maxHeight: 'min(70vh, 520px)',
                            overflowY: 'auto',
                          }}
                        >
                          {EQUIPMENT_SUBCATEGORIES.map((item) => (
                            <Link
                              key={item.href}
                              href={item.href}
                              className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors duration-150 whitespace-nowrap"
                              onClick={() => {
                                setIsCatalogOpen(false)
                                setIsEquipmentFlyoutOpen(false)
                              }}
                            >
                              {item.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <Link
                    href="/catalog/raskhodnyematerialy"
                    className="block px-4 py-3 text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors duration-150 whitespace-nowrap"
                    onClick={() => setIsCatalogOpen(false)}
                  >
                    Расходные материалы
                  </Link>
                  <Link
                    href="/videonabludenie"
                    className="block px-4 py-3 text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors duration-150 whitespace-nowrap"
                    onClick={() => setIsCatalogOpen(false)}
                  >
                    Видеонаблюдение
                  </Link>
                  <Link
                    href="/programmnoeobespechenie"
                    className="block px-4 py-3 text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors duration-150 whitespace-nowrap"
                    onClick={() => setIsCatalogOpen(false)}
                  >
                    Программное обеспечение
                  </Link>
                  <div className="border-t border-gray-100 my-1"></div>
                  <Link
                    href="/catalog"
                    className="block px-4 py-3 text-primary-600 font-semibold hover:bg-primary-50 transition-colors duration-150 whitespace-nowrap"
                    onClick={() => setIsCatalogOpen(false)}
                  >
                    Все категории
                  </Link>
                </div>
              )}
            </div>
            <div
              className="relative"
              onMouseEnter={handleBusinessMouseEnter}
              onMouseLeave={handleBusinessMouseLeave}
            >
              <button
                className={`text-gray-700 hover:text-primary-600 transition-colors duration-200 flex items-center ${isBusinessOpen ? 'text-primary-600' : ''}`}
                onClick={() => setIsBusinessOpen(!isBusinessOpen)}
                aria-expanded={isBusinessOpen}
                aria-haspopup="true"
              >
                Бизнес решения
                <svg className={`w-4 h-4 ml-1 transition-transform duration-200 ${isBusinessOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {isBusinessOpen && (
                <div
                  className="absolute top-full left-0 mt-2 bg-white rounded-lg shadow-2xl border border-gray-200"
                  onMouseEnter={handleBusinessMouseEnter}
                  onMouseLeave={handleBusinessMouseLeave}
                  style={{
                    zIndex: 99999,
                    minWidth: '200px',
                    width: 'max-content',
                    maxWidth: '280px',
                    padding: '0.5rem 0',
                  }}
                >
                  <Link
                    href="/business/restaurant"
                    className="block px-4 py-3 text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors duration-150 whitespace-nowrap"
                    onClick={() => setIsBusinessOpen(false)}
                  >
                    Общепит
                  </Link>
                  <Link
                    href="/business/retail"
                    className="block px-4 py-3 text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors duration-150 whitespace-nowrap"
                    onClick={() => setIsBusinessOpen(false)}
                  >
                    Розничная торговля
                  </Link>
                  <Link
                    href="/business/services"
                    className="block px-4 py-3 text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors duration-150 whitespace-nowrap"
                    onClick={() => setIsBusinessOpen(false)}
                  >
                    Услуги
                  </Link>
                  <Link
                    href="/avtomatizatsciaobshepita"
                    className="block px-4 py-3 text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors duration-150 whitespace-nowrap"
                    onClick={() => setIsBusinessOpen(false)}
                  >
                    Автоматизация общепита
                  </Link>
                </div>
              )}
            </div>
            <Link href="/spisokuslug" className="text-gray-700 hover:text-primary-600 transition">
              Услуги
            </Link>
            <a
              href={ECOSYSTEM_SITES.digital.urlHeader}
              className="text-gray-700 hover:text-primary-600 transition"
              rel="noopener noreferrer"
            >
              Разработка
            </a>
            <Link href="/blog" className="text-gray-700 hover:text-primary-600 transition">
              Блог
            </Link>
            <Link href="/contacts" className="text-gray-700 hover:text-primary-600 transition">
              Контакты
            </Link>
            <Link href="/promotions" className="text-gray-700 hover:text-primary-600 transition">
              Акции
            </Link>
          </nav>

          {/* Mobile: logo + call + burger (cart/contact live in bottom bar) */}
          <div className="flex md:hidden items-center gap-1 shrink-0">
            <a
              href="tel:+74232799759"
              aria-label="Позвонить"
              className="min-h-11 min-w-11 flex items-center justify-center text-primary-600 hover:bg-primary-50 rounded-lg"
            >
              <Phone className="w-5 h-5" />
            </a>
            <button
              type="button"
              className="min-h-11 min-w-11 p-2.5 text-gray-700 hover:text-primary-600 hover:bg-gray-100 rounded-lg active:scale-[0.96] transition flex items-center justify-center"
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-label={isMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav-sheet"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            <a href="tel:+74232799759" className="flex items-center space-x-2 text-primary-600 hover:text-primary-700">
              <Phone className="w-5 h-5" />
              <span className="font-semibold">+7 (423) 2-799-759</span>
            </a>
            <button
              onClick={toggleCart}
              aria-label={totalItems > 0 ? `Корзина, ${totalItems} товаров` : 'Корзина'}
              className="relative bg-white border-2 border-primary-600 text-primary-600 px-4 py-2 rounded-lg hover:bg-primary-50 active:scale-[0.96] transition font-semibold flex items-center justify-center"
            >
              <ShoppingCart className="w-5 h-5" />
              {totalItems > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center tabular-nums">
                  {totalItems}
                </span>
              )}
              <span className="ml-2">Корзина</span>
            </button>
            <button
              onClick={() => openAssistant(true)}
              aria-label="Связаться с нами"
              className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 active:scale-[0.96] transition font-semibold flex items-center justify-center"
            >
              <MessageCircle className="w-5 h-5 mr-2" />
              Связаться
            </button>
          </div>
        </div>
      </div>

      {/* Mobile nav sheet */}
      {isMenuOpen && (
        <div className="md:hidden fixed inset-0 z-[1100]" id="mobile-nav-sheet">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Закрыть меню"
            onClick={closeMobileMenu}
          />
          <nav
            role="dialog"
            aria-modal="true"
            aria-label="Меню сайта"
            className="absolute inset-x-0 top-0 bottom-0 bg-white flex flex-col shadow-2xl"
            style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            <div className="flex items-center justify-between h-14 px-4 border-b shrink-0">
              <span className="text-lg font-bold text-primary-600">
                World<span className="text-primary-800">Cashbox</span>
              </span>
              <button
                type="button"
                onClick={closeMobileMenu}
                className="min-h-11 min-w-11 flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
                aria-label="Закрыть меню"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1 pb-24">
              <Link href="/about" className="block py-3 text-base text-gray-800 hover:text-primary-600 border-b border-gray-100" onClick={closeMobileMenu}>
                О нас
              </Link>

              <div className="py-2 border-b border-gray-100">
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Каталог</div>
                <div className="flex items-center justify-between">
                  <Link
                    href="/oborudovaniekatalog"
                    className="block py-2.5 text-base text-gray-800 hover:text-primary-600"
                    onClick={closeMobileMenu}
                  >
                    Оборудование
                  </Link>
                  <button
                    type="button"
                    className="min-h-11 min-w-11 flex items-center justify-center text-gray-500 hover:text-primary-600"
                    aria-expanded={isMobileEquipmentOpen}
                    aria-label={isMobileEquipmentOpen ? 'Скрыть подкатегории оборудования' : 'Показать подкатегории оборудования'}
                    onClick={() => setIsMobileEquipmentOpen((open) => !open)}
                  >
                    <ChevronRight className={`w-5 h-5 transition-transform ${isMobileEquipmentOpen ? 'rotate-90' : ''}`} />
                  </button>
                </div>
                {isMobileEquipmentOpen && (
                  <div className="pl-3 border-l border-primary-100 mb-2">
                    {EQUIPMENT_SUBCATEGORIES.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="block py-2.5 text-sm text-gray-600 hover:text-primary-600"
                        onClick={closeMobileMenu}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                )}
                <Link href="/catalog/raskhodnyematerialy" className="block py-2.5 text-base text-gray-800 hover:text-primary-600" onClick={closeMobileMenu}>
                  Расходные материалы
                </Link>
                <Link href="/videonabludenie" className="block py-2.5 text-base text-gray-800 hover:text-primary-600" onClick={closeMobileMenu}>
                  Видеонаблюдение
                </Link>
                <Link href="/programmnoeobespechenie" className="block py-2.5 text-base text-gray-800 hover:text-primary-600" onClick={closeMobileMenu}>
                  Программное обеспечение
                </Link>
                <Link href="/catalog" className="block py-2.5 text-base text-primary-600 font-semibold" onClick={closeMobileMenu}>
                  Все категории
                </Link>
              </div>

              <div className="py-2 border-b border-gray-100">
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Бизнес решения</div>
                <Link href="/business/restaurant" className="block py-2.5 text-base text-gray-800 hover:text-primary-600" onClick={closeMobileMenu}>Общепит</Link>
                <Link href="/business/retail" className="block py-2.5 text-base text-gray-800 hover:text-primary-600" onClick={closeMobileMenu}>Розничная торговля</Link>
                <Link href="/business/services" className="block py-2.5 text-base text-gray-800 hover:text-primary-600" onClick={closeMobileMenu}>Услуги</Link>
                <Link href="/avtomatizatsciaobshepita" className="block py-2.5 text-base text-gray-800 hover:text-primary-600" onClick={closeMobileMenu}>Автоматизация общепита</Link>
              </div>

              <Link href="/spisokuslug" className="block py-3 text-base text-gray-800 hover:text-primary-600 border-b border-gray-100" onClick={closeMobileMenu}>Услуги</Link>
              <a
                href={ECOSYSTEM_SITES.digital.urlHeader}
                className="block py-3 text-base text-gray-800 hover:text-primary-600 border-b border-gray-100"
                rel="noopener noreferrer"
                onClick={closeMobileMenu}
              >
                {ECOSYSTEM_SITES.digital.label}
              </a>
              <a
                href={ECOSYSTEM_SITES.evobox.urlHeader}
                className="block py-3 text-base text-gray-800 hover:text-primary-600 border-b border-gray-100"
                rel="noopener noreferrer"
                onClick={closeMobileMenu}
              >
                {ECOSYSTEM_SITES.evobox.label}
              </a>
              <Link href="/blog" className="block py-3 text-base text-gray-800 hover:text-primary-600 border-b border-gray-100" onClick={closeMobileMenu}>Блог</Link>
              <Link href="/contacts" className="block py-3 text-base text-gray-800 hover:text-primary-600 border-b border-gray-100" onClick={closeMobileMenu}>Контакты</Link>
              <Link href="/promotions" className="block py-3 text-base text-gray-800 hover:text-primary-600" onClick={closeMobileMenu}>Акции</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
