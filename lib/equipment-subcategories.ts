export type EquipmentSubcategory = {
  name: string
  href: string
}

/** Единый список подкатегорий оборудования для меню, каталога и карточек. */
export const EQUIPMENT_SUBCATEGORIES: EquipmentSubcategory[] = [
  { name: 'Онлайн-кассы', href: '/catalog/onlainkassy' },
  { name: 'Кассы Эвотор', href: '/kassy-evotor' },
  { name: 'Фискальные регистраторы', href: '/catalog/fiscalnyeregistratory' },
  { name: 'Сканеры штрих-кода', href: '/catalog/skaneryshtrikhkoda' },
  { name: 'Принтеры этикеток и чеков', href: '/catalog/printerchekov' },
  { name: 'Денежные ящики', href: '/catalog/denezhnyiyaschik' },
  { name: 'Весы', href: '/catalog/scales' },
  { name: 'POS-оборудование', href: '/catalog/posoborudovaniye' },
  { name: 'Эквайринг', href: '/catalog/acquiring' },
  { name: 'ТСД', href: '/catalog/tsd' },
  { name: 'Детекторы и счетчики банкнот', href: '/catalog/banknote' },
  { name: 'Системы вызова персонала', href: '/catalog/sistemyvyzovapersonala' },
]
