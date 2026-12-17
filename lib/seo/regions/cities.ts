export type SeoCity = {
  slug: string
  name: string
  /** в … (предложный падеж) */
  inLocative: string
  /** … (родительный: «для бизнеса Хабаровска») */
  genitive: string
  region: string
  /** приоритет в sitemap / хабах */
  priority: 'core' | 'primorye' | 'dfo'
}

/** Города и регионы присутствия WorldCashbox для programmatic SEO */
export const SEO_CITIES: SeoCity[] = [
  {
    slug: 'vladivostok',
    name: 'Владивосток',
    inLocative: 'во Владивостоке',
    genitive: 'Владивостока',
    region: 'Приморский край',
    priority: 'core',
  },
  {
    slug: 'artem',
    name: 'Артём',
    inLocative: 'в Артёме',
    genitive: 'Артёма',
    region: 'Приморский край',
    priority: 'primorye',
  },
  {
    slug: 'nakhodka',
    name: 'Находка',
    inLocative: 'в Находке',
    genitive: 'Находки',
    region: 'Приморский край',
    priority: 'primorye',
  },
  {
    slug: 'ussuriysk',
    name: 'Уссурийск',
    inLocative: 'в Уссурийске',
    genitive: 'Уссурийска',
    region: 'Приморский край',
    priority: 'primorye',
  },
  {
    slug: 'bolshoy-kamen',
    name: 'Большой Камень',
    inLocative: 'в Большом Камне',
    genitive: 'Большого Камня',
    region: 'Приморский край',
    priority: 'primorye',
  },
  {
    slug: 'arsenyev',
    name: 'Арсеньев',
    inLocative: 'в Арсеньеве',
    genitive: 'Арсеньева',
    region: 'Приморский край',
    priority: 'primorye',
  },
  {
    slug: 'spassk-dalny',
    name: 'Спасск-Дальний',
    inLocative: 'в Спасске-Дальнем',
    genitive: 'Спасска-Дальнего',
    region: 'Приморский край',
    priority: 'primorye',
  },
  {
    slug: 'partizansk',
    name: 'Партизанск',
    inLocative: 'в Партизанске',
    genitive: 'Партизанска',
    region: 'Приморский край',
    priority: 'primorye',
  },
  {
    slug: 'dalnegorsk',
    name: 'Дальнегорск',
    inLocative: 'в Дальнегорске',
    genitive: 'Дальнегорска',
    region: 'Приморский край',
    priority: 'primorye',
  },
  {
    slug: 'lesozavodsk',
    name: 'Лесозаводск',
    inLocative: 'в Лесозаводске',
    genitive: 'Лесозаводска',
    region: 'Приморский край',
    priority: 'primorye',
  },
  {
    slug: 'primorskiy-kray',
    name: 'Приморский край',
    inLocative: 'в Приморском крае',
    genitive: 'Приморского края',
    region: 'Приморский край',
    priority: 'core',
  },
  {
    slug: 'khabarovsk',
    name: 'Хабаровск',
    inLocative: 'в Хабаровске',
    genitive: 'Хабаровска',
    region: 'Хабаровский край',
    priority: 'dfo',
  },
  {
    slug: 'blagoveshchensk',
    name: 'Благовещенск',
    inLocative: 'в Благовещенске',
    genitive: 'Благовещенска',
    region: 'Амурская область',
    priority: 'dfo',
  },
  {
    slug: 'yuzhno-sakhalinsk',
    name: 'Южно-Сахалинск',
    inLocative: 'в Южно-Сахалинске',
    genitive: 'Южно-Сахалинска',
    region: 'Сахалинская область',
    priority: 'dfo',
  },
  {
    slug: 'petropavlovsk-kamchatsky',
    name: 'Петропавловск-Камчатский',
    inLocative: 'в Петропавловске-Камчатском',
    genitive: 'Петропавловска-Камчатского',
    region: 'Камчатский край',
    priority: 'dfo',
  },
  {
    slug: 'yakutsk',
    name: 'Якутск',
    inLocative: 'в Якутске',
    genitive: 'Якутска',
    region: 'Республика Саха (Якутия)',
    priority: 'dfo',
  },
]

export function getSeoCity(slug: string): SeoCity | undefined {
  return SEO_CITIES.find((city) => city.slug === slug)
}
