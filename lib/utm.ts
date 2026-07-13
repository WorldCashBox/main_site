import { SITE_URL } from '@/lib/site'

export type UtmParams = {
  source: string
  medium: string
  campaign: string
  content?: string
  term?: string
}

/** Собрать URL с UTM-метками для отчётов Метрики (счётчик 49121116). */
export function buildUtmUrl(path: string, params: UtmParams): string {
  const base = path.startsWith('http') ? path : `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
  const url = new URL(base)
  url.searchParams.set('utm_source', params.source)
  url.searchParams.set('utm_medium', params.medium)
  url.searchParams.set('utm_campaign', params.campaign)
  if (params.content) url.searchParams.set('utm_content', params.content)
  if (params.term) url.searchParams.set('utm_term', params.term)
  return url.toString()
}

/**
 * Ссылки для поля «Сайт» во внешних площадках.
 * Вставляйте в 2ГИС, Яндекс.Бизнес, Telegram, каталог партнёра Эвотор.
 */
export const INBOUND_UTM_LINKS = {
  /** Поле «Сайт» в карточке 2ГИС */
  gis2Profile: buildUtmUrl('/', {
    source: '2gis',
    medium: 'profile',
    campaign: 'local',
  }),
  /** Поле «Сайт» в Яндекс.Бизнес / карточке на Картах */
  yandexBusiness: buildUtmUrl('/', {
    source: 'yandex_maps',
    medium: 'business_card',
    campaign: 'local',
  }),
  /** Описание / закреп / bio Telegram-канала или бота */
  telegramBio: buildUtmUrl('/', {
    source: 'telegram',
    medium: 'channel_bio',
    campaign: 'social',
  }),
  /** Пост или рассылка в Telegram */
  telegramPost: buildUtmUrl('/', {
    source: 'telegram',
    medium: 'post',
    campaign: 'social',
  }),
  /** Карточка партнёра на evotor.ru (или другой каталог Эвотор) */
  evotorPartner: buildUtmUrl('/', {
    source: 'evotor',
    medium: 'partner_listing',
    campaign: 'partner',
  }),
  /** QR на визитке / офлайн */
  offlineQr: buildUtmUrl('/', {
    source: 'offline',
    medium: 'qr',
    campaign: 'visit_card',
  }),
} as const

/** Исходящие ссылки экосистемы (с worldcashbox на digital / evobox). */
export function ecosystemOutboundUrl(
  target: 'digital' | 'evobox',
  placement: 'header' | 'footer' | 'content',
  baseUrl: string
): string {
  return buildUtmUrl(baseUrl, {
    source: 'worldcashbox',
    medium: placement,
    campaign: 'ecosystem',
    content: target,
  })
}
