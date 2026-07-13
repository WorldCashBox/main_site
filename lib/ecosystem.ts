/** Сквозные ссылки экосистемы WorldCash (внешние домены). */
export const ECOSYSTEM_SITES = {
  digital: {
    label: 'Разработка и CRM',
    url: 'https://digital.worldcashbox.ru/',
    description: 'CRM, сайты, боты, ИИ и интеграции',
  },
  evobox: {
    label: 'EVOBOX — Эвотор',
    url: 'https://evoboxvl.ru/',
    description: 'Онлайн-кассы и смарт-терминалы Эвотор',
  },
} as const

export type EcosystemSiteKey = keyof typeof ECOSYSTEM_SITES
