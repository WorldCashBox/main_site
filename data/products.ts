export interface Product {
  homeRank?: number
  categoryRank?: number
  id: string
  name: string
  category: string
  subcategory?: string
  price?: number
  image?: string
  images?: string[] // Массив изображений для разных ракурсов (3D эффект)
  description: string
  features: string[]
  specifications?: Record<string, string>
  /** Общая группа модификаций (тарифы / виды), задаётся вручную */
  variantGroupId?: string
  /** Короткая подпись в списке модификаций («1 месяц») */
  variantLabel?: string
  /** Открывать этот SKU из каталога / выбирать по умолчанию */
  isVariantDefault?: boolean
  // Поля для интеграции с СБИС
  sbisId?: string | number // ID товара в СБИС (артикул или идентификатор)
  sbisPriceListId?: number // ID прайс-листа в СБИС
  priceUpdatedAt?: string // Дата последнего обновления цены из СБИС
  sales?: { backorder?: boolean; leadTime?: string; showQuantity?: boolean }
  stock?: number // Количество товара на складе
  inStock?: boolean // Наличие товара (true если stock > 0)
  stockUpdatedAt?: string // Дата последнего обновления остатков из СБИС
  sbisWarehouseId?: string // ID склада в СБИС (UUID)
  /** Когда карточка впервые появилась в каталоге сайта (импорт или ручное создание) */
  createdAt?: string
}

// Статические товары удалены - все товары теперь управляются через админ панель
export const products: Product[] = []

/** Fallback для клиентских компонентов; источник правды — data/categories.json */
export const categories = [
  { id: 'equipment', name: 'Оборудование', icon: '🖥️' },
  { id: 'consumables', name: 'Расходные материалы', icon: '📄' },
  { id: 'software', name: 'Программное обеспечение', icon: '💾' },
  { id: 'services', name: 'Услуги', icon: '🔧' },
]

/** @deprecated Используйте data/categories.json через /api/categories */
export const subcategories: Record<string, string[]> = {
  equipment: [
    'drawers',
    'fiscal_registrars',
    'smart_cash_registers',
    'printers',
    'scanners',
    'weights',
    'pos',
    'acquiring',
    'tsd',
    'banknote',
    'staff_call',
    'banknote_counters',
    'banknote_detectors',
    'fiscal_storage',
  ],
  consumables: [
    'consumables_for_printers',
    'consumables_for_scanners',
    'consumables_for_scales',
  ],
  software: [
    'saby',
    'accounting',
    'crm',
    'restaurant',
    'cloud',
    'datamobile',
    '1c',
    'kleverens',
    'dalion',
    'frontol',
    'electronic_delivery',
  ],
  video: [
    'cameras',
    'accessories',
    'mounting',
    'brackets',
    'ups',
    'batteries',
    'storage',
  ],
  services: [
    'marking',
    'automation',
    'consulting',
  ],
}
