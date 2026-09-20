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

- `CMS_RELEASE_DELIVERY_SECRET` — at least 32 characters
- `CMS_RELEASE_STORAGE_ROOT` — absolute path outside the Git checkout
- Production target: `/var/lib/worldcashbox/cms-releases`

If `CMS_PREVIEW_DELIVERY_SECRET` is also set, it **must differ** from the release
secret. Matching non-empty secrets fail closed with HTTP 503
(`release_unavailable`). Secret values are never logged.

Missing or unsafe configuration fails closed with HTTP 503.

## Storage layout

```text
<CMS_RELEASE_STORAGE_ROOT>/
  .activation.lock          # present only while an activation is in progress
  releases/<release_id>.json
  releases/<release_id>.applied_at
  active.json
```

Root and directories use mode `0700`; snapshot/pointer files use mode `0600`.

### Exact-byte immutability

Snapshots store the **raw verified request body bytes** (no re-serialization, no
trailing newline). On `EEXIST`, replay is allowed only when
`existingBuffer.equals(incomingBody)`. Any other body for the same `release_id`
returns HTTP 409 `release_replay_conflict`.

### Activation lock and release ordering

Activation is serialized with an exclusive filesystem lock
(`.activation.lock`, `O_EXCL` / `wx`). Concurrent callers wait briefly and retry;
lock acquisition timeout fails closed with HTTP 503 `activation_busy` and does
not mutate `active.json`.

Under the lock the receiver:

1. Reads and fully validates `active.json` plus its snapshot (exact pointer keys,
   UUID, checksum, RFC3339; envelope re-validated with checksum recomputation).
2. Treats only real `ENOENT` as “no deployment”. Corrupt/malformed pointer or
   missing/invalid snapshot → HTTP 503 `deployment_corrupt`. POST never
   overwrites a corrupt pointer (snapshot may already be staged).
3. Rejects `release_number` lower than the active one → 409 `stale_release`.
4. Rejects the same `release_number` with a different id/checksum → 409
   `release_number_conflict`.
5. Allows activation only when there is no active deployment or the incoming
   `release_number` is strictly greater (rollback publishes a new higher number).

### Manual lock recovery

If a process crashes while holding `.activation.lock`, the file may remain.
The receiver **does not** auto-delete stale locks (that would be unsafe without
proving no other writer exists).

Safe recovery on the host:

1. Confirm no `node`/container process for this site is running a receive.
2. Inspect `active.json` and `releases/` for consistency.
3. Only then remove `<CMS_RELEASE_STORAGE_ROOT>/.activation.lock` as the deploy
   operator.
4. Re-run an identical delivery (exact body + HMAC) if activation was incomplete.

### Symlink protection

Before any mkdir/write the receiver resolves the nearest existing ancestor,
`realpath`s it, rejects symlink path components, and rejects effective targets
inside the Git checkout or `/var/www/worldcashbox`. After mkdir it re-checks
`realpath` of the storage root.

## Contract

Accepts only `org_id=wcb`, `site_key=worldcashbox`, `environment=production`,
`renderer_contract=worldcashbox@1`, one `page.home` / `route:/` / schema 1 entry,
and empty `assets`. Max body 64 KiB. Signature header:
`X-WCB-Release-Signature: sha256=<hex>` over raw body bytes.

Vendored schema: `contracts/cms-release/page_home_v1.json`.

## Checks

```bash
npm run test:cms-release
npm run build
```
