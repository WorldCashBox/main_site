---
name: decisions
description: User-approved SEO/GEO strategy decisions for WorldCashBox
type: reference
---

# Decisions — WorldCashBox
**Last Updated**: 2026-06-22

## Approved

```yaml
- id: DEC-001
  date: 2026-06-22
  decision: "Канонический домен — https://worldcashbox.ru (SITE_URL, metadataBase, sitemap, JSON-LD)"
  rationale: "Единый бренд и консолидация ссылочного веса; legacy-домен остаётся только с редиректом"
  approved_by: user
  supersedes: null

- id: DEC-002
  date: 2026-06-22
  decision: "301-редирект worldcashboxvl.ru → worldcashbox.ru (включая www → apex)"
  rationale: "Сохранение SEO при миграции; конфиг в nginx/worldcashbox.conf"
  approved_by: user
  supersedes: null
```

## Advisory (skill-inferred, not yet confirmed)

_None._

## Decision Log Format

```yaml
- id: DEC-NNN
  date: YYYY-MM-DD
  decision: "..."
  rationale: "..."
  approved_by: user
  supersedes: null
```
