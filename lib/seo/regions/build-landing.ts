import type { FaqItem } from '@/lib/seo/jsonld'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { COMPANY } from '@/lib/site'
import { getSeoCity, SEO_CITIES, type SeoCity } from '@/lib/seo/regions/cities'
import {
  getSeoIntent,
  INTENT_GROUPS,
  SEO_INTENTS,
  type SeoIntent,
} from '@/lib/seo/regions/intents'

export type RegionLanding = {
  city: SeoCity
  intent: SeoIntent
  path: string
  title: string
  description: string
  h1: string
  lead: string
  definition: string
  benefits: string[]
  steps: Array<{ title: string; text: string }>
  faq: FaqItem[]
  breadcrumbs: Array<{ name: string; path: string }>
  keywords: string[]
  relatedPath: string
  relatedLabel: string
}

export type CityHub = {
  city: SeoCity
  path: string
  title: string
  description: string
  h1: string
  lead: string
  groups: Array<{
    key: SeoIntent['group']
    title: string
    items: Array<{ slug: string; name: string; path: string; h1: string }>
  }>
  faq: FaqItem[]
  breadcrumbs: Array<{ name: string; path: string }>
}

function fill(template: string, city: SeoCity, intent?: SeoIntent): string {
  return template
    .replaceAll('{city}', city.name)
    .replaceAll('{inLocative}', city.inLocative)
    .replaceAll('{genitive}', city.genitive)
    .replaceAll('{region}', city.region)
    .replaceAll('{name}', intent?.name ?? '')
    .replaceAll('{company}', COMPANY.name)
}

export function regionLandingPath(citySlug: string, intentSlug: string): string {
  return `/regions/${citySlug}/${intentSlug}`
}

export function cityHubPath(citySlug: string): string {
  return `/regions/${citySlug}`
}

export function buildRegionLanding(citySlug: string, intentSlug: string): RegionLanding | null {
  const city = getSeoCity(citySlug)
  const intent = getSeoIntent(intentSlug)
  if (!city || !intent) return null

  const path = regionLandingPath(city.slug, intent.slug)
  const title =
    intent.slug === 'evotor'
      ? `Купить кассу Эвотор ${city.inLocative}`
      : `${intent.titlePhrase} ${city.inLocative}`
  const description = fill(intent.descriptionTemplate, city, intent)
  const h1 =
    intent.slug === 'evotor'
      ? `Купить кассу Эвотор ${city.inLocative}`
      : `${intent.h1} ${city.inLocative}`
  const lead = fill(
    `WorldCashbox помогает бизнесу ${city.genitive}: ${intent.name} — подбор, поставка, регистрация и настройка под ключ. Офис во Владивостоке, поставки и поддержка по ${city.region} и Дальнему Востоку.`,
    city,
    intent
  )

  return {
    city,
    intent,
    path,
    title,
    description,
    h1,
    lead,
    definition: intent.definition,
    benefits: intent.benefits.map((item) => fill(item, city, intent)),
    steps: intent.steps.map((step) => ({
      title: step.title,
      text: fill(step.text, city, intent),
    })),
    faq: intent.faqTemplates.map((item) => ({
      question: fill(item.question, city, intent),
      answer: fill(item.answer, city, intent),
    })),
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'Регионы', path: '/regions' },
      { name: city.name, path: cityHubPath(city.slug) },
      { name: intent.h1, path },
    ],
    keywords: intent.keywords.map((kw) => `${kw} ${city.name}`),
    relatedPath:
      intent.slug === 'evotor' ? `/kassy-evotor/${city.slug}` : intent.relatedPath,
    relatedLabel: intent.relatedLabel,
  }
}

export function buildCityHub(citySlug: string): CityHub | null {
  const city = getSeoCity(citySlug)
  if (!city) return null

  const path = cityHubPath(city.slug)
  const grouped = new Map<SeoIntent['group'], CityHub['groups'][number]['items']>()

  for (const intent of SEO_INTENTS) {
    const items = grouped.get(intent.group) || []
    items.push({
      slug: intent.slug,
      name: intent.name,
      h1: intent.h1,
      path: regionLandingPath(city.slug, intent.slug),
    })
    grouped.set(intent.group, items)
  }

  const groups = Array.from(grouped.entries())
    .map(([key, items]) => ({
      key,
      title: INTENT_GROUPS[key].title,
      order: INTENT_GROUPS[key].order,
      items,
    }))
    .sort((a, b) => a.order - b.order)
    .map(({ key, title, items }) => ({ key, title, items }))

  return {
    city,
    path,
    title: `Эвотор и кассовое оборудование ${city.inLocative}`,
    description: fill(
      'Кассы Эвотор, онлайн-кассы, POS, ТСД и автоматизация бизнеса {inLocative}. WorldCashbox — официальный партнёр АТОЛ, Эвотор, POSCenter и DataMobile. Доставка и настройка по {region}.',
      city
    ),
    h1: `Эвотор и кассовое оборудование ${city.inLocative}`,
    lead: fill(
      'Подбираем и настраиваем онлайн-кассы, POS-системы, ТСД и ПО для розницы, общепита и складов {inLocative}. Регистрация в ФНС, ОФД, маркировка «Честный знак» и поддержка.',
      city
    ),
    groups,
    faq: [
      {
        question: fill('Работаете ли вы {inLocative}?', city),
        answer: fill(
          'Да. Офис WorldCashbox во Владивостоке, а поставки, настройка и поддержка доступны {inLocative} и по {region}. Много задач решаем удалённо.',
          city
        ),
      },
      {
        question: fill('Какие услуги доступны бизнесу {genitive}?', city),
        answer:
          'Продажа касс и периферии, регистрация в ФНС, ОФД, маркировка, ЕГАИС, внедрение DataMobile/iiko/Frontol, сервис и обучение персонала.',
      },
      {
        question: 'Как оставить заявку?',
        answer: `Позвоните ${COMPANY.phone}, напишите на ${COMPANY.email} или оставьте заявку на сайте — менеджер рассчитает решение под вашу точку.`,
      },
    ],
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'Регионы', path: '/regions' },
      { name: city.name, path },
    ],
  }
}

/** Полная матрица city×intent — для sitemap и on-demand SSR. */
export function getAllRegionStaticParams(): Array<{ city: string; intent: string }> {
  const params: Array<{ city: string; intent: string }> = []
  for (const city of SEO_CITIES) {
    for (const intent of SEO_INTENTS) {
      params.push({ city: city.slug, intent: intent.slug })
    }
  }
  return params
}

/**
 * Урезанный набор для pre-render на CI (меньше памяти/времени сборки).
 * Остальные URL из sitemap отдаются on-demand (dynamicParams=true).
 */
const PRIORITY_INTENT_SLUGS = [
  'kassovoe-oborudovanie',
  'onlain-kassy',
  'fiskalnye-registratory',
  'pos-sistemy',
  'tsd',
  'datamobile',
  'markirovka',
  'ts-piot',
  'ofd',
  'registraciya-kassy',
  'evotor',
  'atol',
  'avtomatizaciya-magazina',
  'avtomatizaciya-kafe',
  'smart-terminal',
  'zamena-fn',
  'tehpodderzhka-kass',
  'kassa-dlya-ip',
] as const

export function getBuildRegionStaticParams(): Array<{ city: string; intent: string }> {
  const priorityIntents = new Set<string>(PRIORITY_INTENT_SLUGS)
  const params: Array<{ city: string; intent: string }> = []

  for (const city of SEO_CITIES) {
    const intents =
      city.priority === 'core'
        ? SEO_INTENTS
        : SEO_INTENTS.filter((intent) => priorityIntents.has(intent.slug))

    for (const intent of intents) {
      if (intent.slug === 'evotor') continue
      params.push({ city: city.slug, intent: intent.slug })
    }
  }

  return params
}

export function getAllCityStaticParams(): Array<{ city: string }> {
  return SEO_CITIES.map((city) => ({ city: city.slug }))
}

export function getAllRegionPaths(): string[] {
  return getAllRegionStaticParams()
    .filter(({ intent }) => intent !== 'evotor')
    .map(({ city, intent }) => regionLandingPath(city, intent))
}

export function getAllCityHubPaths(): string[] {
  return SEO_CITIES.map((city) => cityHubPath(city.slug))
}

export function buildRegionLandingMetadata(citySlug: string, intentSlug: string) {
  const landing = buildRegionLanding(citySlug, intentSlug)
  if (!landing) return undefined
  return buildPageMetadata({
    title: landing.title,
    description: landing.description,
    path: landing.path,
  })
}

export function buildCityHubMetadata(citySlug: string) {
  const hub = buildCityHub(citySlug)
  if (!hub) return undefined
  return buildPageMetadata({
    title: hub.title,
    description: hub.description,
    path: hub.path,
  })
}

export function countProgrammaticPages(): {
  cities: number
  intents: number
  landings: number
  hubs: number
  total: number
} {
  const cities = SEO_CITIES.length
  const intents = SEO_INTENTS.length
  const landings = cities * intents
  const hubs = cities
  return {
    cities,
    intents,
    landings,
    hubs,
    total: landings + hubs + 1,
  }
}
