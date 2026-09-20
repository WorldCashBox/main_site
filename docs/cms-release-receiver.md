# CMS release receiver (dark, Slice 04)

Isolated production-release endpoints for Sites CMS:

- `POST /api/cms-release/receive`
- `GET /api/cms-release/deployment`

The receiver validates HMAC, identity, `page.home@1` schema and checksums, then
stores immutable snapshots under `CMS_RELEASE_STORAGE_ROOT`. The public homepage,
Hero, SEO and legacy `data/products.json` / `data/promotions.json` /
`data/articles/` are not read or written by this path.

## Runtime configuration

Server-only environment (never browser-exposed, never commit values):

- `CMS_RELEASE_DELIVERY_SECRET` — at least 32 characters; distinct from preview
- `CMS_RELEASE_STORAGE_ROOT` — absolute path outside the Git checkout

  Production target: `/var/lib/worldcashbox/cms-releases`

Missing or unsafe configuration fails closed with HTTP 503.

## Storage layout

```text
<CMS_RELEASE_STORAGE_ROOT>/
  releases/<release_id>.json
  releases/<release_id>.applied_at
  active.json
```

Root and directories use mode `0700`; snapshot/pointer files use mode `0600`.
Snapshots are published through an exclusive temp file, `fsync`, and a hard-link
to the final path (`EEXIST` becomes identical replay or HTTP 409). The active
pointer is written through temp + atomic rename. If a snapshot exists without an
active pointer, an identical POST finishes activation safely.

## Contract

Accepts only `org_id=wcb`, `site_key=worldcashbox`, `environment=production`,
`renderer_contract=worldcashbox@1`, one `page.home` / `route:/` / schema 1 entry,
and empty `assets`. Max body 64 KiB. Signature header:
`X-WCB-Release-Signature: sha256=<hex>` over raw body bytes.

Vendored schema: `contracts/cms-release/page_home_v1.json`.

## Checks

```bash
node --test tests/cms-release-*.test.mjs
npm run build
```
