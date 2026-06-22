export type GeoDefinitionEntry = {
  term: string
  definition: string
}

export const GEO_DEFINITIONS: Record<string, GeoDefinitionEntry> = {
  datamobile: {
    term: 'DataMobile',
    definition:
      'российское ПО для автоматизации торговых залов и складов: инвентаризация, приёмка, отгрузка и маркировка на мобильных терминалах с обменом данными с 1С и другими учётными системами.',
  },
  'business/retail': {
    term: 'Автоматизация розницы',
    definition:
      'комплекс кассового оборудования, ПО и услуг для магазинов и аптек: онлайн-кассы, сканеры, весы, учётные системы и интеграция с маркировкой и ОФД.',
  },
  'catalog/onlainkassy': {
    term: 'Онлайн-касса',
    definition:
      'кассовая техника, которая формирует фискальные чеки и передаёт данные о продажах в ФНС через оператора фискальных данных (ОФД) в режиме реального времени согласно 54-ФЗ.',
  },
  'catalog/fiscalnyeregistratory': {
    term: 'Фискальный регистратор',
    definition:
      'устройство, которое печатает фискальные чеки и передаёт данные в ОФД, но не ведёт полноценный товарный учёт — его подключают к POS-системе или кассовому ПО на компьютере.',
  },
  'catalog/tsd': {
    term: 'ТСД',
    definition:
      'терминал сбора данных — мобильное устройство со сканером штрихкода для инвентаризации, приёмки и отгрузки товара на складе или в торговом зале.',
  },
  contacts: {
    term: 'WorldCashbox',
    definition:
      'компания во Владивостоке с 2014 года: продажа, настройка и сервис кассового оборудования, POS-систем и ПО. Официальный партнёр АТОЛ, Эвотор, POSCenter и DataMobile.',
  },
}

export function getGeoDefinition(routeKey: string): GeoDefinitionEntry | undefined {
  return GEO_DEFINITIONS[routeKey]
}
