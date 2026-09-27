# CMS catalog release receiver (Slice 07 receive + Slice 08 public pin)

Isolated catalog-release endpoints for Sites CMS products/taxonomy:

- `POST /api/cms-catalog-release/receive`
- `GET /api/cms-catalog-release/deployment`

This stream is independent from content releases (`worldcashbox@1/@2`). The
receiver stores snapshots under `CMS_CATALOG_RELEASE_STORAGE_ROOT` and does
**not** write `data/products.json`, `data/categories.json`, or `public/images`.

Public catalog cutover (Slice 08) is a separate reader pin:

- `CMS_CATALOG_PUBLIC_RENDER_MODE` (`legacy` | `shadow` | `cms`)
- `CMS_CATALOG_PUBLIC_RELEASE_ID` (UUID served by `lib/cms-catalog-public`)

Delivering a release updates the store and deployment status; it does **not**
move the public pin. Operators re-pin explicitly. Legacy JSON is
fallback/rollback only while mode is `cms`.

## Runtime configuration

Server-only environment:

- `CMS_CATALOG_RELEASE_DELIVERY_SECRET` — at least 32 characters; must differ
  from `CMS_RELEASE_DELIVERY_SECRET` and `CMS_PREVIEW_DELIVERY_SECRET`
- `CMS_CATALOG_RELEASE_STORAGE_ROOT` — absolute path outside the Git checkout
  and not nested under `CMS_RELEASE_STORAGE_ROOT`
- Production target: `/var/lib/worldcashbox/cms-catalog-releases`

## Contract

`renderer_contract=worldcashbox-catalog@1`:

1. entries[0] = `catalog.taxonomy@1` / `catalog:taxonomy`
2. remaining entries = `product@1` / `product:{id}` matching `payload.id`
3. assets = exact media closure of product `gallery` refs (may be empty)

Raw envelope limit: 10 MiB. Exact-byte immutability, activation lock, symlink
rejection and ordering rules match the content receiver.

## Checks

```bash
npm run test:cms-release
npm run build
```
