# CMS blog release receiver (Slice 09)

Isolated blog-release endpoints for Sites CMS articles:

- `POST /api/cms-blog-release/receive`
- `GET /api/cms-blog-release/deployment`

This stream is independent from content (`worldcashbox@1/@2`) and catalog
(`worldcashbox-catalog@1`) releases. The receiver stores snapshots under
`CMS_BLOG_RELEASE_STORAGE_ROOT` and does **not** write `data/articles/` or
other legacy article files.

Public blog cutover is a separate reader pin:

- `CMS_BLOG_PUBLIC_RENDER_MODE` (`legacy` | `shadow` | `cms`)
- `CMS_BLOG_PUBLIC_RELEASE_ID` (UUID served by `lib/cms-blog-public`)

Delivering a release updates the store and deployment status; it does **not**
move the public pin. Operators re-pin explicitly. Legacy `data/articles/` is
fallback/rollback only while mode is `cms`.

## Runtime configuration

Server-only environment:

- `CMS_BLOG_RELEASE_DELIVERY_SECRET` — at least 32 characters; must differ from
  content, catalog, and preview delivery secrets
- `CMS_BLOG_RELEASE_STORAGE_ROOT` — absolute path outside the Git checkout and
  not nested under content or catalog release storage
- Production target: `/var/lib/worldcashbox/cms-blog-releases`

## Contract

`renderer_contract=worldcashbox-blog@1`:

1. entries are `article@1` / `article:{slug}` matching `payload.slug`
2. assets = exact media closure referenced by articles (may be empty)

Raw envelope limit: 10 MiB. Exact-byte immutability, activation lock, symlink
rejection and ordering rules match the content receiver.

## Checks

```bash
npm run test:cms-release
npm run build
```
