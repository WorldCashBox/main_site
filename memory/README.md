# SEO/GEO Memory — WorldCashBox

Project memory for the [seo-geo-claude-skills](https://github.com/aaron-he-zhu/seo-geo-claude-skills) pack.

## Structure

| Path | Tier | Purpose |
|------|------|---------|
| `hot-cache.md` | HOT | Auto-read each session (≤80 lines). Keywords, competitors, priorities, metrics |
| `open-loops.md` | HOT | Unresolved tasks and blockers |
| `decisions.md` | WARM | User-approved strategy decisions |
| `glossary.md` | WARM | Project terminology |
| `research/` | WARM | Keyword, SERP, competitor, gap analysis outputs |
| `content/` | WARM | Briefs, drafts, calendar |
| `audits/` | WARM | Monthly audit blocks |
| `monitoring/` | WARM | Rank history CSV, reports |
| `entities/` | WARM | Entity optimization profiles |
| `archive/` | COLD | Archived stale files |
| `privacy/` | COLD | GDPR tombstones |

## Cursor commands

| Command | Use for |
|---------|---------|
| `/seo-geo-auto` | Any SEO goal — auto-routes |
| `/seo-geo-research` | Keywords, SERP, competitors, gaps |
| `/seo-geo-create` | Content, meta, schema |
| `/seo-geo-audit` | On-page, technical, GEO, authority |
| `/seo-geo-track` | Rankings, alerts, reports, memory |

## Next steps

1. `/seo-geo-research worldcashbox.ru --competitors` (after naming competitors)
2. `/seo-geo-audit https://worldcashbox.ru --tech`
3. Connect GSC → update metrics in `hot-cache.md`
