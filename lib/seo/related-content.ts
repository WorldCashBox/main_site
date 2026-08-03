export const RELATED_CONTENT: Record<string, string[]> = {
  'catalog/onlainkassy': ['kak-vybrat-onlain-kassu', 'chto-takoe-ofd', 'pos-terminal-vs-onlain-kassa'],
  'catalog/fiscalnyeregistratory': [
    'fiskalnyj-nakopitel',
    'kak-vybrat-onlain-kassu',
    'pos-terminal-vs-onlain-kassa',
  ],
  'catalog/tsd': ['kak-vybrat-tsd', 'datamobile-vs-1c'],
  'catalog/skaneryshtrikhkoda': ['kak-vybrat-tsd'],
  'catalog/printerchekov': ['pos-terminal-vs-onlain-kassa'],
  'catalog/scales': ['kak-vybrat-onlain-kassu'],
  'catalog/raskhodnyematerialy': ['fiskalnyj-nakopitel'],
  datamobile: ['datamobile-vs-1c', 'markirovka-chestnyj-znak', 'kak-vybrat-tsd'],
  'ts-piot': ['markirovka-chestnyj-znak', 'kak-vybrat-onlain-kassu', 'fiskalnyj-nakopitel'],
  promotions: ['kak-vybrat-onlain-kassu', 'markirovka-chestnyj-znak'],
  'business/retail': ['kak-vybrat-onlain-kassu', 'markirovka-chestnyj-znak'],
  'business/restaurant': ['iiko-dlya-restorana', 'avtomatizatsiya-kafe', 'egais-dlya-magazina'],
  contacts: ['kak-vybrat-onlain-kassu', 'chto-takoe-ofd'],
}

export function getRelatedArticleSlugs(routeKey: string): string[] {
  return RELATED_CONTENT[routeKey] ?? []
}
