# SEO/GEO Changelog — WorldCashbox

**Период:** P0–P3 (2026-06) + programmatic regions (2026-03-17)  
**Канонический домен:** `https://worldcashbox.ru`  
**Legacy:** `worldcashboxvl.ru` → 301 (nginx-конфиг готов)

---

## Programmatic SEO — регионы (2026-03-17)

Масштабирование под сотни коммерческих запросов «услуга/товар + город»:

- `/regions` — хаб по городам ДФО
- `/regions/[city]` — хаб города (все интенты)
- `/regions/[city]/[intent]` — посадочная страница

**Данные:** `lib/seo/regions/cities.ts`, `intents.ts`, `build-landing.ts`  
**Семантика:** `lib/seo/keywords-core.ts`  
**Sitemap:** все city hubs + landings  
**Охват:** ~16 городов × ~30 интентов ≈ 480+ лендингов + хабы

Примеры URL:
- `/regions/vladivostok/onlain-kassy`
- `/regions/nakhodka/evotor`
- `/regions/khabarovsk/markirovka`

---

## Что видно на сайте (UI / контент)

### Главная и каталог
- Каталог на главной и `/catalog` — **товары сразу в HTML** (без «Загрузка товаров…»), поиск и фильтры работают на клиенте.
- Блок **FAQ** внизу ключевых страниц (раскрывающиеся `<details>`).
- Блок **«Полезные материалы»** — ссылки на статьи блога с категорий и бизнес-страниц.
- **Акции** на главной — из `/api/promotions`; если пусто, блок скрывается.

### Категории с товарами (SSR)
Страницы с товарами в исходном HTML:
- `/catalog/onlainkassy` — GeoDefinition «Онлайн-касса», таблица сравнения касс
- `/catalog/fiscalnyeregistratory` — GeoDefinition «Фискальный регistратор»
- `/catalog/skaneryshtrikhkoda`, `/catalog/printerchekov`, `/catalog/scales`
- `/catalog/raskhodnyematerialy`, `/catalog/denezhnyiyaschik`

### GEO-определения (под H1)
- `/datamobile` — DataMobile
- `/business/retail` — Автоматизация розницы
- `/catalog/tsd` — ТСД
- `/contacts` — WorldCashbox (краткое описание компании)

### Контакты и карты
- **Яндекс.Карта** (iframe) под адресом на `/contacts`
- Координаты офиса: **43.120875, 131.912479** (ул. Толстого 32а)
- Ссылка на [профиль Яндекс.Карт](https://yandex.ru/profile/-/CTEnm4~Y)

### Блог (`/blog`)
10 статей в `data/articles/`:

| Slug | Тема |
|------|------|
| kak-vybrat-onlain-kassu | Выбор онлайн-кассы |
| chto-takoe-ofd | ОФД |
| markirovka-chestnyj-znak | Маркировка |
| datamobile-vs-1c | DataMobile vs 1С |
| avtomatizatsiya-kafe | Автоматизация кафе |
| fiskalnyj-nakopitel | Фискальный накопитель |
| egais-dlya-magazina | ЕГАИС для магазина |
| kak-vybrat-tsd | Выбор ТСД |
| iiko-dlya-restorana | iiko для ресторана |
| pos-terminal-vs-onlain-kassa | POS vs онлайн-касса |

### О компании
- `/about` — блок **EntityProfile** с sameAs (Яндекс.Карты, 2GIS)

### Прочее
- **Favicon** — прозрачный PNG (`app/icon.png`, `public/icon.png`)
- В футере — ссылка «Полезные материалы» → `/blog`
- Карточки товаров `/products/[id]` — SSR с уникальными meta

---

## Внутренняя реализация (код / инфра)

### SEO-ядро (`lib/seo/`, `lib/site.ts`)
- `robots.ts`, `sitemap.ts` — статика + товары + блог
- `metadata.ts`, `pages.ts`, `jsonld.ts`, `layout-helper.tsx`
- `geo-definitions.ts` — словарь GEO-терминов по маршрутам
- `related-content.ts` — связи страница → статьи блога
- `lib/site.ts` — SITE_URL, COMPANY, SAME_AS_LINKS, координаты geo
- ~28 layout'ов с уникальными title/description через `createSeoLayout()`
- Organization JSON-LD в корневом layout
- `/admin` — `noindex`

### SSR каталога (P3)
- `lib/products-server.ts` — чтение `data/products.json` на сервере
- `lib/catalog-filters.ts` — фильтры по подкатегориям/ключевым словам
- `lib/catalog-pages.ts` — конфиг страниц категорий
- `lib/catalog-page-server.tsx` — server helper
- `components/catalog/CategoryProductsClient.tsx` — клиентский UI категории
- `components/ProductsCatalog.tsx` — prop `initialProducts`

### Компоненты SEO
- `FaqSection`, `GeoDefinition`, `RelatedArticles`, `YandexMap`
- `CashRegisterComparison`, `EntityProfile`, `ArticleContent`
- `YandexMetrika` — цели `lead_form`, `add_to_cart` (ждёт ID в env)

### Блог
- `app/blog/`, `app/blog/[slug]/`
- `lib/articles.ts`, `lib/articles-server.ts`

### Деплой (готово в репо, не применено на сервере)
- `nginx/worldcashbox.conf` — 301 с vl.ru, www→apex, SSL placeholders
- `ecosystem.config.js` — `NEXT_PUBLIC_SITE_URL`
- `.env.example` — SITE_URL + Metrika ID
- `DEPLOY_SEO.md` — чеклист после получения доступа

### Project memory (`memory/`)
- `hot-cache.md` — статус P0–P3, hero KW (estimated)
- `open-loops.md` — деплой, Metrika, GSC
- `decisions.md` — DEC-001 canonical, DEC-002 301
- `audits/2026-06.md` — лог аудитов
- `content/calendar/active-calendar.md` — 10 статей done

---

## Не в scope / ждёт пользователя

- DNS, SSL, PM2 на проде
- `NEXT_PUBLIC_YANDEX_METRIKA_ID` в production
- Яндекс.Вебмастер, Google Search Console
- Keyword research с реальными объёмами (Wordstat/GSC)
- Core Web Vitals (hero → `next/image`) — отдельный этап

---

## Проверка после деплоя

1. View Source `/` и `/catalog/onlainkassy` — названия товаров в HTML
2. `/sitemap.xml` — 10 URL `/blog/*`
3. `/contacts` — карта с меткой по координатам 43.120875, 131.912479
4. `curl -I https://worldcashboxvl.ru` → 301 на apex

Подробный чеклист: [`DEPLOY_SEO.md`](DEPLOY_SEO.md)
