import { Product } from '@/data/products'

export type CatalogFilterSlug =
  | 'onlainkassy'
  | 'fiscalnyeregistratory'
  | 'skaneryshtrikhkoda'
  | 'printerchekov'
  | 'scales'
  | 'raskhodnyematerialy'
  | 'denezhnyiyaschik'

function includesAny(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase()
  return keywords.some((keyword) => lower.includes(keyword))
}

function isOnlineCashRegister(product: Product): boolean {
  return (
    product.category === 'equipment' &&
    (product.subcategory === 'smart_cash_registers' ||
      includesAny(product.name, ['онлайн-касс', 'онлайн касс', 'эвотор']) ||
      includesAny(product.description, ['онлайн-касс', 'онлайн касс', 'облачная касс']))
  )
}

function isFiscalRegistrar(product: Product): boolean {
  return (
    product.category === 'equipment' &&
    (product.subcategory === 'fiscal_registrars' ||
      includesAny(product.name, ['фискальный регистратор', 'фискальные регистраторы']) ||
      includesAny(product.description, ['фискальный регистратор', 'фискальные регистраторы']))
  )
}

function isBarcodeScanner(product: Product): boolean {
  return (
    product.category === 'equipment' &&
    (product.subcategory === 'scanners' ||
      includesAny(product.name, ['сканер', 'scanner']) ||
      includesAny(product.description, ['сканер', 'scanner']))
  )
}

function isReceiptPrinter(product: Product): boolean {
  return (
    product.category === 'equipment' &&
    (product.subcategory === 'printers' ||
      includesAny(product.name, ['принтер', 'термопринтер']) ||
      includesAny(product.description, ['принтер', 'термопринтер']))
  )
}

function isScale(product: Product): boolean {
  return (
    product.category === 'equipment' &&
    (product.subcategory === 'weights' ||
      includesAny(product.name, ['вес', 'scale']) ||
      includesAny(product.description, ['вес', 'scale']))
  )
}

function isCashDrawer(product: Product): boolean {
  return (
    product.category === 'equipment' &&
    (product.subcategory === 'drawers' ||
      includesAny(product.name, ['денежный ящик', 'денежные ящики']) ||
      includesAny(product.description, ['денежный ящик', 'денежные ящики']))
  )
}

const FILTERS: Record<CatalogFilterSlug, (product: Product) => boolean> = {
  onlainkassy: isOnlineCashRegister,
  fiscalnyeregistratory: isFiscalRegistrar,
  skaneryshtrikhkoda: isBarcodeScanner,
  printerchekov: isReceiptPrinter,
  scales: isScale,
  raskhodnyematerialy: (product) => product.category === 'consumables',
  denezhnyiyaschik: isCashDrawer,
}

export function filterCatalogProducts(
  slug: CatalogFilterSlug,
  products: Product[]
): Product[] {
  const predicate = FILTERS[slug]
  return products.filter(predicate)
}
