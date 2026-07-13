/** Сквозные ссылки экосистемы WorldCash (внешние домены). */
import { ecosystemOutboundUrl } from '@/lib/utm'

const DIGITAL_BASE = 'https://digital.worldcashbox.ru/'
const EVOBOX_BASE = 'https://evoboxvl.ru/'

export const ECOSYSTEM_SITES = {
  digital: {
    label: 'Разработка и CRM',
    url: ecosystemOutboundUrl('digital', 'footer', DIGITAL_BASE),
    urlHeader: ecosystemOutboundUrl('digital', 'header', DIGITAL_BASE),
    urlFooter: ecosystemOutboundUrl('digital', 'footer', DIGITAL_BASE),
    description: 'CRM, сайты, боты, ИИ и интеграции',
  },
  evobox: {
    label: 'EVOBOX — Эвотор',
    url: ecosystemOutboundUrl('evobox', 'footer', EVOBOX_BASE),
    urlHeader: ecosystemOutboundUrl('evobox', 'header', EVOBOX_BASE),
    urlFooter: ecosystemOutboundUrl('evobox', 'footer', EVOBOX_BASE),
    description: 'Онлайн-кассы и смарт-терминалы Эвотор',
  },
} as const

export type EcosystemSiteKey = keyof typeof ECOSYSTEM_SITES
