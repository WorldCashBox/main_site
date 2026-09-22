# CMS catalog release receiver (dark, Slice 07)

Isolated catalog-release endpoints for Sites CMS products/taxonomy:

- `POST /api/cms-catalog-release/receive`
- `GET /api/cms-catalog-release/deployment`

This stream is independent from content releases (`worldcashbox@1/@2`). It does
not write `data/products.json`, `data/categories.json`, or `public/images`, and
does not switch the public catalog renderer (Slice 08).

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
