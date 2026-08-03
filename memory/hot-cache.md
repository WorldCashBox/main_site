# WorldCashBox — SEO Memory (hot cache)
**Last Updated**: 2026-06-22 | **Project Status**: Active — P3 code complete (pre-deploy)

## Site Profile
- **Canonical domain**: https://worldcashbox.ru
- **Legacy redirect**: worldcashboxvl.ru → worldcashbox.ru (301, nginx config ready)
- **Stack**: Next.js 14, TypeScript, Tailwind; deploy Beget + PM2 + nginx
- **Business**: B2B интернет-магазин POS-оборудования (кассы, сканеры, принтеры, терминалы, весы, ТСД, ОФД, ПО)
- **Primary market**: Россия (ru), региональный фокус: Владивосток / Приморский край

## Implementation Status (code)
| Phase | Scope | Status |
|-------|--------|--------|
| P0–P1 | robots, sitemap, meta/OG, JSON-LD, product SSR, nginx redirect template | **done** |
| P2 | FAQ, GeoDefinition, blog (5 articles), EntityProfile, News API | **done** |
| P3 | Catalog SSR, GEO definitions, RelatedArticles, YandexMap, 5 new articles, memory sync | **done** (local) |
| Deploy | DNS, SSL, PM2, Webmaster, Metrika ID | **blocked** — нет доступа |

## Active Target Keywords (Top 10-20)

### Hero Keywords (Priority 1, estimated)
| Keyword | Current Rank | Target Rank | Volume | Status |
|---------|--------------|-------------|--------|--------|
| онлайн-касса Владивосток | — | top-10 | est. | content ready, no GSC |
| купить POS-терминал | — | top-10 | est. | SSR catalog |
| фискальный регистратор | — | top-10 | est. | SSR + article |
| ТСД склад купить | — | top-10 | est. | article + catalog |
| DataMobile 1С | — | top-10 | est. | /datamobile + article |

### Secondary Keywords (Priority 2)
| Keyword | Current Rank | Target Rank | Volume | Status |
|---------|--------------|-------------|--------|--------|
| маркировка честный знак касса | — | top-20 | est. | article exists |
| ЕГАИС магазин оборудование | — | top-20 | est. | article P3 |
| фискальный накопитель срок | — | top-20 | est. | article P3 |
| iiko ресторан настройка | — | top-20 | est. | article P3 |

_Full keyword research with volumes: pending GSC / Wordstat after deploy_

## Primary Competitors (Top 3-5)
1. **_TBD_** — Strengths: _pending competitor-analysis_ | Position: _unknown_

## Current Optimization Priorities
1. **Deploy to worldcashbox.ru** — Status: blocked | Impact: H | See `DEPLOY_SEO.md`
2. **Yandex Metrika ID in production** — Status: pending user | Impact: M
3. **GSC + Webmaster baseline** — Status: post-deploy | Impact: H
4. **Keyword research with real volumes** — Status: post-GSC | Impact: H
5. **Core Web Vitals (hero images → next/image)** — Status: backlog | Impact: M

## Key Metrics Snapshot
**Last Metrics Update**: _not yet connected (pre-deploy)_

## Quick Reference Notes
- SEO lib: `lib/seo/` — metadata, jsonld, pages, layout-helper, geo-definitions, related-content
- Catalog SSR: `lib/catalog-filters.ts`, `lib/products-server.ts`, `components/catalog/CategoryProductsClient.tsx`
- Blog: `data/articles/` (10 articles), `app/blog/`
- Product categories: see `categories.json`
- GSC / Analytics / Metrika: _not connected yet_

_For project terminology, see: memory/glossary.md_

## Session note (2026-08-03) — акции + ТС ПИоТ
- Added homepage promotions seed (`data/promotions.json`) + stronger `/promotions` SEO/FAQ
- New landing `/ts-piot` (primary KW: ТС ПИоТ / модуль маркировки касса) + homepage `TsPiotSection`
- GEO definition + FAQ JSON-LD + related: markirovka-chestnyj-znak
- Assumption: Evotor promo prices/conditions mirror partner program — ops must confirm before ads/claims
- Next: manager confirm actual promo terms; optionally blog refresh linking to /ts-piot
