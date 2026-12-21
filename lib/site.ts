export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://worldcashbox.ru'

export const SITE_NAME = 'WorldCashbox'

export const SITE_DESCRIPTION =
  'Кассовое оборудование и POS-системы во Владивостоке и ДФО: онлайн-кассы, ТСД, маркировка, ОФД. Официальный партнёр АТОЛ, Эвотор, POSCenter, DataMobile — подбор и настройка под ключ.'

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
  geo: { latitude: 43.120875, longitude: 131.912479 },
  foundedYear: 2014,
} as const

export const SAME_AS_LINKS = [
  {
    label: 'Разработка и CRM — digital.worldcashbox.ru',
    url: 'https://digital.worldcashbox.ru/',
  },
  {
    label: 'Внедрение Bitrix24 — digital.worldcashbox.ru',
    url: 'https://digital.worldcashbox.ru/services/bitrix24',
  },
  {
    label: 'WorldCashbox Digital во Владивостоке',
    url: 'https://digital.worldcashbox.ru/regions/vladivostok',
  },
  {
    label: 'EVOBOX — онлайн-кассы Эвотор',
    url: 'https://evoboxvl.ru/',
  },
  {
    label: 'WorldCashbox на Яндекс.Картах',
    url: 'https://yandex.ru/profile/-/CTEnm4~Y',
  },
  {
    label: 'WorldCashbox в 2GIS',
    url: 'https://2gis.ru/vladivostok/firm/70000001030029102',
  },
] as const

export function absoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${SITE_URL}${normalized}`
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength - 1).trim()}…`
}
