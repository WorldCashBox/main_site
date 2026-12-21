export type HeroCopy = {
  eyebrow: string
  title_line_1: string
  title_line_2: string
  lead: string
  supporting_line: string
  primary_cta_label: string
  secondary_cta_label: string
  benefits: [
    { key: 'equipment_selection'; text: string },
    { key: 'one_stop_solution'; text: string },
    { key: 'turnkey_integration'; text: string },
  ]
}

export const DEFAULT_HERO_COPY: HeroCopy = {
  eyebrow: 'Эвотор и кассы во Владивостоке',
  title_line_1: 'Эвотор и онлайн-кассы',
  title_line_2: 'во Владивостоке',
  lead: 'Продажа, регистрация и настройка Эвотор и POS — от подбора до запуска под ключ',
  supporting_line: 'Индивидуальный подход • Полная интеграция • Техническая поддержка',
  primary_cta_label: 'Получить консультацию',
  secondary_cta_label: 'Смотреть каталог',
  benefits: [
    { key: 'equipment_selection', text: 'Индивидуальный подбор оборудования' },
    { key: 'one_stop_solution', text: 'Решаем все в режиме одного окна' },
    { key: 'turnkey_integration', text: 'Настройка и интеграция под ключ' },
  ],
}
