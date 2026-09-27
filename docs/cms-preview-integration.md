# CMS preview receiver (worldcashbox)

Production cutover for the hero preview receiver. The route is
`/cms-preview/<uuid>` and the two receiver endpoints are
`/api/cms-preview/receive` and `/api/cms-preview/session`. It never writes to
public content files or changes the homepage's default hero text. Runtime
`data/products.json`, `data/promotions.json`, and `data/articles/` are backed
up and restored by `scripts/deploy-production.sh` around `git reset --hard`.

Required server-only environment: `CMS_PREVIEW_DELIVERY_SECRET` (same as Sites
`PREVIEW_DELIVERY_SECRET`, at least 32 characters),
`CMS_PREVIEW_RENDERER_BUILD` (actual deployed commit SHA), and an absolute
`CMS_PREVIEW_STORE_DIR` outside the Git checkout with private permissions.
Missing configuration fails closed. Do not place credentials in tracked
`ecosystem.config.js` or browser-exposed variables.
The deploy script writes only the non-secret build SHA to `.env.production`
after checkout; operators must provision the secret and store path separately.

Production rollout is gated. The existing PM2 config contains live Saby and
Content Hub credentials, while the server `.env.production` does not. Before
switching to this branch, back up the server config and env with owner-only
permissions, populate `SBIS_SERVICE_KEY` and `CONTENT_HUB_API_KEY` in the env,
then verify the application reads them there. The existing values may be used
temporarily for preview deployment if Saby administration access is unavailable;
this is credential externalization, not rotation. Rotate the Content Hub key
on both ends and verify publish separately. An authorized Saby administrator
must later replace the Saby integration credentials and verify price sync.
Do not revoke an old key until its replacement is working. Existing Git
history still contains the old values; removing them from HEAD is not history
cleanup.

The production checkout also has operator-created files. Inventory and back
them up, and check for path collisions with incoming tracked files before any
reset. The checked-in deploy script refuses to reset non-data tracked changes,
but the currently deployed script lacks that guard, so a push to `main` is not
a safe rollout mechanism until the server side is prepared and verified.

Current contracts:

- `worldcashbox@2` + `route=/` — hero text plus resolved
  `hero.media.left/right.{src,alt}` absolute URLs (legacy `@1` text-only OK);
- `worldcashbox-blog@1` + `route=/blog/{slug}` — `payload.article` as
  `article@1` (cover/section image URLs `https://` or `/…`). Mapped to the
  public article layout on `/cms-preview/{id}` without reading the blog pin.

The receiver enforces HMAC, **256-KiB** limit, fixed audience/schema/route,
checksums, build and expiry. Files are created atomically and same-ID replay
cannot replace a different snapshot. The signed token is never sent in a URL
query; the browser exchanges its fragment for an HttpOnly cookie. The preview
route has a visible banner and noindex/private/no-store headers; analytics are
not initialized there. Preview never writes `data/articles/` or moves
`CMS_BLOG_PUBLIC_RELEASE_ID`.

Local checks: `node --test tests/cms-preview-*.test.mjs`,
`node node_modules/typescript/bin/tsc --noEmit`, `npm run build`. For a
deployed receiver, source the server-only preview environment and run
`node tests/cms-preview-http-smoke.mjs` with
`CMS_PREVIEW_SMOKE_ORIGIN` set to its loopback origin. The site project
currently has no noninteractive ESLint configuration, so `npm run lint`
prompts instead of checking code.
