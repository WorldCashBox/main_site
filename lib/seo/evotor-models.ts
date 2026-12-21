import type { FaqItem } from '@/lib/seo/jsonld'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { EVOTOR_MODELS } from '@/lib/seo/kassy-evotor'

export type EvotorModelLanding = {
  slug: string
  path: string
  name: string
  productId: string
  title: string
  description: string
  h1: string
  lead: string
  definition: string
  benefits: string[]
  faq: FaqItem[]
}

const MODEL_COPY: Record<
  string,
  { definition: string; lead: string; benefits: string[] }
> = {
  'evotor-6': {
    definition:
      'Эвотор 6 — компактная онлайн-касса 3 в 1: чек, сканер штрихкодов и марок, приём карт.',
    lead:
      'Купить Эвотор 6 во Владивостоке в WorldCashbox: подбор комплекта, ФН, ОФД, регистрация и настройка под магазин или услуги.',
    benefits: [
      'Встроенный сканер для штрихкодов и маркировки',
      'Компактный корпус для небольшого прилавка',
      'Приём карт и приложений Эвотор',
      'Запуск под ключ во Владивостоке',
    ],
  },
  'evotor-5i': {
    definition:
      'Эвотор 5i — касса и терминал оплаты в одном устройстве для выезда, курьеров и маленьких точек.',
    lead:
      'Купить Эвотор 5i во Владивостоке: мобильная онлайн-касса с эквайрингом, регистрацией и обучением курьеров.',
    benefits: [
      'Лёгкий корпус для доставки',
      'Встроенный приём карт',
      'Автономная работа',
      'Чек 54-ФЗ у клиента',
    ],
  },
  'evotor-7-3': {
    definition:
      'Эвотор 7.3 — смарт-терминал с экраном 7 дюймов и аккумулятором для торговли, салонов и выезда.',
    lead:
      'Купить Эвотор 7.3 во Владивостоке в WorldCashbox: автономная касса, ФН, ОФД и настройка приложений.',
    benefits: [
      'Работа без розетки',
      'Удобный экран для кассира',
      'Подходит магазину, салону и услугам',
      'Регистрация и техподдержка',
    ],
  },
  'evotor-10': {
    definition:
      'Эвотор 10 — онлайн-касса с широким экраном для кафе, ресторанов и точек с большим меню.',
    lead:
      'Купить Эвотор 10 во Владивостоке: касса для общепита, настройка меню, эквайринг и запуск.',
    benefits: [
      'Большой экран для блюд и модификаторов',
      'Удобно кассиру в зале',
      'Приложения общепита',
      'Поставка и настройка WorldCashbox',
    ],
  },
  'evotor-power-st': {
    definition:
      'Эвотор Power — производительный смарт-терминал для интенсивной розницы.',
    lead:
      'Купить Эвотор Power во Владивостоке: мощная касса для магазина с потоком, периферией и запуском под ключ.',
    benefits: [
      'Запас производительности на кассе',
      'Работа с периферией магазина',
      'Маркировка и товароучёт',
      'Настройка WorldCashbox',
    ],
  },
}

export function getEvotorModelLanding(slug: string): EvotorModelLanding | null {
  const model = EVOTOR_MODELS.find((item) => item.slug === slug)
  const copy = MODEL_COPY[slug]
  if (!model || !copy) return null

  return {
    slug: model.slug,
    path: `/catalog/${model.slug}`,
    name: model.name,
    productId: model.productId,
    title: `Купить ${model.name} во Владивостоке`,
    description: `${copy.lead} Цена и наличие — у менеджера WorldCashbox.`,
    h1: `Купить ${model.name} во Владивостоке`,
    lead: copy.lead,
    definition: copy.definition,
    benefits: copy.benefits,
    faq: [
      {
        question: `Где купить ${model.name} во Владивостоке?`,
        answer:
          'В WorldCashbox: офис на ул. Толстого 32а, офис 308, телефон +7 (423) 2-799-759. Можно посмотреть модель и забрать комплект.',
      },
      {
        question: `Что входит в запуск ${model.name}?`,
        answer:
          'Касса, фискальный накопитель, ОФД, регистрация в ФНС и базовая настройка. Сканер и эквайринг добавляем по задаче точки.',
      },
    ],
  }
}

export function getEvotorModelStaticParams(): Array<{ slug: string }> {
  return EVOTOR_MODELS.map((item) => ({ slug: item.slug }))
}

export function getAllEvotorModelPaths(): string[] {
  return EVOTOR_MODELS.map((item) => `/catalog/${item.slug}`)
}

export function buildEvotorModelMetadata(slug: string) {
  const landing = getEvotorModelLanding(slug)
  if (!landing) return undefined
  return buildPageMetadata({
    title: landing.title,
    description: landing.description,
    path: landing.path,
  })
}
