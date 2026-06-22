import { CatalogFilterSlug } from '@/lib/catalog-filters'

export type CatalogPageConfig = {
  slug: CatalogFilterSlug
  title: string
  subtitle: string
  searchPlaceholder: string
  orderMessage: string
  orderProduct: string
  variant?: 'default' | 'onlainkassy'
  geoRouteKey?: string
}

export const CATALOG_PAGE_CONFIG: Record<CatalogFilterSlug, CatalogPageConfig> = {
  onlainkassy: {
    slug: 'onlainkassy',
    title: 'Онлайн-кассы',
    subtitle: 'Современные онлайн-кассы для автоматизации торговли',
    searchPlaceholder: 'Поиск онлайн-касс...',
    orderMessage: 'Заказ онлайн-касс',
    orderProduct: 'Онлайн-кассы',
    variant: 'onlainkassy',
    geoRouteKey: 'catalog/onlainkassy',
  },
  fiscalnyeregistratory: {
    slug: 'fiscalnyeregistratory',
    title: 'Фискальные регистраторы',
    subtitle: 'Фискальные регистраторы для розницы и общепита',
    searchPlaceholder: 'Поиск фискальных регистраторов...',
    orderMessage: 'Заказ фискального регистратора',
    orderProduct: 'Фискальные регистраторы',
    geoRouteKey: 'catalog/fiscalnyeregistratory',
  },
  skaneryshtrikhkoda: {
    slug: 'skaneryshtrikhkoda',
    title: 'Сканеры штрихкода',
    subtitle: 'Сканеры штрихкода для магазинов и складов',
    searchPlaceholder: 'Поиск сканеров...',
    orderMessage: 'Заказ сканера штрихкода',
    orderProduct: 'Сканеры штрихкода',
  },
  printerchekov: {
    slug: 'printerchekov',
    title: 'Принтеры чеков',
    subtitle: 'Чековые принтеры для касс и POS-терминалов',
    searchPlaceholder: 'Поиск принтеров чеков...',
    orderMessage: 'Заказ принтера чеков',
    orderProduct: 'Принтеры чеков',
  },
  scales: {
    slug: 'scales',
    title: 'Весы',
    subtitle: 'Торговые и фасовочные весы для магазинов',
    searchPlaceholder: 'Поиск весов...',
    orderMessage: 'Заказ весов',
    orderProduct: 'Весы',
  },
  raskhodnyematerialy: {
    slug: 'raskhodnyematerialy',
    title: 'Расходные материалы',
    subtitle: 'Расходные материалы для касс, принтеров и сканеров',
    searchPlaceholder: 'Поиск расходных материалов...',
    orderMessage: 'Заказ расходных материалов',
    orderProduct: 'Расходные материалы',
  },
  denezhnyiyaschik: {
    slug: 'denezhnyiyaschik',
    title: 'Денежные ящики',
    subtitle: 'Денежные ящики для POS-систем и касс',
    searchPlaceholder: 'Поиск денежных ящиков...',
    orderMessage: 'Заказ денежного ящика',
    orderProduct: 'Денежные ящики',
  },
}
