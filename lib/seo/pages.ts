import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo/metadata'
import type { FaqItem } from '@/lib/seo/jsonld'

type PageSeoConfig = {
  metadata: Metadata
  faq?: FaqItem[]
  breadcrumbs?: Array<{ name: string; path: string }>
}

function page(
  title: string,
  description: string,
  path: string,
  extras?: Pick<PageSeoConfig, 'faq' | 'breadcrumbs'>
): PageSeoConfig {
  return {
    metadata: buildPageMetadata({ title, description, path }),
    ...extras,
  }
}

export const PAGE_SEO: Record<string, PageSeoConfig> = {
  about: page(
    'О компании',
    'WorldCashbox — более 10 лет на рынке автоматизации бизнеса во Владивостоке. Официальный партнёр АТОЛ, Эвотор, POSCenter и DataMobile.',
    '/about',
    {
      breadcrumbs: [
        { name: 'Главная', path: '/' },
        { name: 'О компании', path: '/about' },
      ],
    }
  ),
  catalog: page(
    'Каталог оборудования и ПО',
    'Каталог кассового оборудования, POS-терминалов, онлайн-касс, ТСД, принтеров и программного обеспечения. Подбор и настройка под ключ.',
    '/catalog',
    {
      breadcrumbs: [
        { name: 'Главная', path: '/' },
        { name: 'Каталог', path: '/catalog' },
      ],
    }
  ),
  contacts: page(
    'Контакты',
    'Свяжитесь с WorldCashbox: телефон +7 (423) 2-799-759, email vl@worldcashbox.ru. Офис во Владивостоке, ул. Толстого 32а.',
    '/contacts',
    {
      breadcrumbs: [
        { name: 'Главная', path: '/' },
        { name: 'Контакты', path: '/contacts' },
      ],
    }
  ),
  services: page(
    'Услуги',
    'Настройка POS-оборудования, интеграция с учётными системами, маркировка «Честный знак», техническая поддержка и обслуживание.',
    '/services'
  ),
  promotions: page(
    'Акции',
    'Актуальные акции и спецпредложения на кассовое оборудование, онлайн-кассы и программное обеспечение от WorldCashbox.',
    '/promotions'
  ),
  privacy: {
    metadata: buildPageMetadata({
      title: 'Политика конфиденциальности',
      description:
        'Политика конфиденциальности и обработки персональных данных WorldCashbox.',
      path: '/privacy',
      noIndex: true,
    }),
  },
  datamobile: page(
    'DataMobile — ПО для ТСД',
    'DataMobile: программное обеспечение для терминалов сбора данных. Стандарт, Pro, Online. Маркировка, RFID, складской учёт.',
    '/datamobile',
    {
      faq: [
        {
          question: 'Что такое DataMobile?',
          answer:
            'DataMobile — программное обеспечение для терминалов сбора данных (ТСД) и мобильных устройств, которое автоматизирует складской и торговый учёт товаров.',
        },
        {
          question: 'Какие версии DataMobile доступны?',
          answer:
            'Доступны версии DataMobile Стандарт, Стандарт Pro и Online с разным набором функций: от базового учёта до работы по заданию, печати этикеток и модулей маркировки и RFID.',
        },
        {
          question: 'Можно ли подключить маркировку в DataMobile?',
          answer:
            'Да, для DataMobile доступны модули маркировки «Честный знак» и RFID, которые расширяют стандартный функционал учёта.',
        },
      ],
      breadcrumbs: [
        { name: 'Главная', path: '/' },
        { name: 'DataMobile', path: '/datamobile' },
      ],
    }
  ),
  programmnoeobespechenie: page(
    'Программное обеспечение',
    'Товароучётные программы, CRM, решения для общепита и розницы. Подбор, поставка и настройка ПО для автоматизации бизнеса.',
    '/programmnoeobespechenie'
  ),
  videonabludenie: page(
    'Видеонаблюдение',
    'Системы видеонаблюдения для магазинов, складов и офисов. Камеры, регистраторы, монтаж и настройка под ключ.',
    '/videonabludenie'
  ),
  'gotovye-komplekty': page(
    'Готовые комплекты',
    'Готовые комплекты кассового оборудования для магазина, кафе и склада. Подбор под задачи бизнеса с установкой и настройкой.',
    '/gotovye-komplekty'
  ),
  oborudovaniekatalog: page(
    'Каталог оборудования',
    'Полный каталог кассового и торгового оборудования: POS-терминалы, фискальные регистраторы, сканеры, принтеры, весы.',
    '/oborudovaniekatalog'
  ),
  spisokuslug: page(
    'Список услуг',
    'Полный перечень услуг WorldCashbox: внедрение POS-систем, настройка оборудования, интеграции, маркировка и поддержка.',
    '/spisokuslug'
  ),
  avtomatizatsciaobshepita: page(
    'Автоматизация общепита',
    'Автоматизация ресторанов, кафе и столовых: POS-системы, учёт продуктов, калькуляция блюд, интеграция с iiko и Frontol.',
    '/avtomatizatsciaobshepita'
  ),
  'business/restaurant': page(
    'Решения для общепита',
    'Комплексная автоматизация кафе и ресторанов: кассы, учёт зала и кухни, маркировка, программы лояльности.',
    '/business/restaurant',
    {
      faq: [
        {
          question: 'Какое оборудование нужно для автоматизации ресторана?',
          answer:
            'Для ресторана обычно требуются POS-терминал или онлайн-касса, фискальный регистратор, принтер чеков, программное обеспечение для зала и кухни, а также интеграция с учётной системой.',
        },
        {
          question: 'Помогаете ли вы с настройкой iiko и Frontol?',
          answer:
            'Да, WorldCashbox подбирает, поставляет и настраивает решения для общепита, включая интеграцию с популярными системами учёта.',
        },
      ],
    }
  ),
  'business/retail': page(
    'Решения для розницы',
    'Автоматизация магазинов и аптек: онлайн-кассы, маркировка, ЕГАИС, Меркурий, складской учёт и аналитика продаж.',
    '/business/retail',
    {
      faq: [
        {
          question: 'Как выбрать онлайн-кассу для магазина?',
          answer:
            'Выбор зависит от формата торговли, необходимости маркировки, интеграции с учётной системой и требований 54-ФЗ. WorldCashbox подберёт модель под ваши задачи.',
        },
        {
          question: 'Поддерживаете ли вы маркировку «Честный знак»?',
          answer:
            'Да, мы настраиваем кассовое оборудование и ПО для работы с маркировкой, включая регистрацию и интеграцию с системой «Честный знак».',
        },
      ],
    }
  ),
  'business/services': page(
    'Решения для сферы услуг',
    'Автоматизация салонов, сервисных центров и компаний сферы услуг: онлайн-запись, CRM, кассы и программы лояльности.',
    '/business/services'
  ),
  'catalog/onlainkassy': page(
    'Онлайн-кассы',
    'Купить онлайн-кассу АТОЛ, Эвотор, POSCenter во Владивостоке. Подбор, доставка, регистрация в ФНС и настройка под ключ.',
    '/catalog/onlainkassy'
  ),
  'catalog/fiscalnyeregistratory': page(
    'Фискальные регистраторы',
    'Фискальные регистраторы для розницы и общепита. Продажа, подключение к ОФД, настройка и техническая поддержка.',
    '/catalog/fiscalnyeregistratory'
  ),
  'catalog/skaneryshtrikhkoda': page(
    'Сканеры штрихкода',
    'Сканеры штрихкода для магазинов и складов: проводные и беспроводные модели, подбор под POS-систему и учётную программу.',
    '/catalog/skaneryshtrikhkoda'
  ),
  'catalog/printerchekov': page(
    'Принтеры чеков',
    'Чековые принтеры для касс и POS-терминалов. Термопечать, совместимость с АТОЛ, Эвотор и POSCenter.',
    '/catalog/printerchekov'
  ),
  'catalog/printers-etiketok': page(
    'Принтеры этикеток',
    'Принтеры этикеток для маркировки товаров и складского учёта. Подбор под DataMobile и учётные системы.',
    '/catalog/printers-etiketok'
  ),
  'catalog/tsd': page(
    'Терминалы сбора данных (ТСД)',
    'ТСД для склада и торговли. Подбор терминалов сбора данных и ПО DataMobile с настройкой под ключ.',
    '/catalog/tsd'
  ),
  'catalog/scales': page(
    'Торговые весы',
    'Торговые и фасовочные весы для магазинов. Интеграция с кассой и товароучётной системой.',
    '/catalog/scales'
  ),
  'catalog/raskhodnyematerialy': page(
    'Расходные материалы',
    'Расходные материалы для касс и принтеров: чековая лента, этикетки, расходники для сканеров и весов.',
    '/catalog/raskhodnyematerialy'
  ),
  'catalog/denezhnyiyaschik': page(
    'Денежные ящики',
    'Денежные ящики для POS-систем и касс. Надёжные модели с подключением к фискальному регистратору.',
    '/catalog/denezhnyiyaschik'
  ),
  'catalog/pricecheckers': page(
    'Прайс-чекеры',
    'Прайс-чекеры для магазинов: самообслуживание покупателей, проверка цены и акций у полки.',
    '/catalog/pricecheckers'
  ),
  'catalog/rfid': page(
    'RFID-оборудование',
    'RFID-считыватели и модули для складского учёта и маркировки. Интеграция с DataMobile.',
    '/catalog/rfid'
  ),
  'catalog/skanery': page(
    'Сканеры',
    'Сканеры для торговли и склада. Подбор моделей под кассовое оборудование и бизнес-процессы.',
    '/catalog/skanery'
  ),
  'catalog/izmeneniya': page(
    'Изменения в законодательстве',
    'Актуальные изменения в законодательстве для кассового оборудования, маркировки и онлайн-касс.',
    '/catalog/izmeneniya'
  ),
}

export function getPageSeo(key: string): PageSeoConfig | undefined {
  return PAGE_SEO[key]
}
