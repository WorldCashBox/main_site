/**
 * Allowlist выгрузки СБИС → сайт.
 * Берём только согласованные группы и точечные позиции; остальной каталог СБИС не создаём.
 * Существующие товары на сайте импорт не удаляет.
 */

export const SBIS_IMPORT_ALLOWED_FOLDERS = [
  'Всё оборудование',
  'Ключи ОФД',
  'Лицензии и тарифы',
  'Программное обеспечение',
  'Услуги для ККТ и Автоматизации',
  'Бухгалтерские услуги',
  'Услуги видеонаблюдение',
  'Расходные материалы',
  'Фискальные накопители',
  'Эквайринг',
  'Банковское оборудование',
  'Онлайн-кассы',
  'Онлайн кассы',
  'POS-оборудование',
  'POS оборудование',
  'Весы',
  'Денежный ящик',
  'Денежные ящики',
  'Принтер чека',
  'Принтер чеков',
  'Принтеры чеков',
  'Принтер этикеток',
  'Принтеры этикеток',
  'Терминал сбора данных',
  'ТСД',
  'Сканеры',
] as const

export const SBIS_IMPORT_ALLOWED_PRODUCTS = [
  'Рутокен Lite',
  'Рутокен ЭЦП 2.0 (идентификатор)',
  'Рутокен ЭЦП 3.0 (идентификатор)',
] as const

export function normalizeSbisName(name: string): string {
  return name
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/["«»]/g, '')
    .replace(/[-–—_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function matchesAllowed(name: string, allowed: string): boolean {
  const n = normalizeSbisName(name)
  const a = normalizeSbisName(allowed)
  if (!n || !a) return false
  return n === a || n.startsWith(`${a} `) || n.startsWith(`${a}(`)
}

export function isAllowedFolderName(name: string): boolean {
  return SBIS_IMPORT_ALLOWED_FOLDERS.some((folder) => matchesAllowed(name, folder))
}

export function isAllowedProductName(name: string): boolean {
  return SBIS_IMPORT_ALLOWED_PRODUCTS.some((product) => matchesAllowed(name, product))
}

export function shouldImportSbisItem(
  productName: string,
  hierarchicalParent: number | undefined,
  allowedFolderIds: Set<number>
): boolean {
  if (isAllowedProductName(productName)) return true
  if (hierarchicalParent != null && allowedFolderIds.has(hierarchicalParent)) return true
  return false
}
