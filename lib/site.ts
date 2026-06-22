export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://worldcashbox.ru'

export const SITE_NAME = 'WorldCashbox'

export const SITE_DESCRIPTION =
  'Продажа и настройка кассового оборудования, POS-систем и программного обеспечения. Официальный партнёр АТОЛ, Эвотор, POSCenter, DataMobile.'

export const COMPANY = {
  name: 'WorldCashbox',
  legalName: 'WorldCashbox',
  phone: '+7 (423) 2-799-759',
  phoneTel: '+74232799759',
  email: 'vl@worldcashbox.ru',
  streetAddress: 'ул. Толстого 32а, офис 308',
  addressLocality: 'Владивосток',
  addressRegion: 'Приморский край',
  postalCode: '690068',
  addressCountry: 'RU',
  geo: { latitude: 43.115542, longitude: 131.885494 },
} as const

export function absoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${SITE_URL}${normalized}`
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength - 1).trim()}…`
}
