import { collapseProductsForCatalog } from '../lib/product-variants.ts'
import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checksum } from '../lib/cms-release/canonical.ts'
import { receiveCatalogRelease } from '../lib/cms-catalog-release/receiver.ts'
import {
  clearCmsCatalogPublicSnapshotCache,
  isCmsCatalogWriteRetired,
  mapCatalogReleaseToPublicModel,
  readPinnedCatalogSnapshot,
  requireCmsCatalogPublicConfig,
  resolveCatalogPublicRenderSource,
} from '../lib/cms-catalog-public/index.ts'

const secret = 'catalog-test-secret-with-at-least-32-characters!'
const contentSecret = 'content-test-secret-with-at-least-32-characters!'

function finalizeEnvelope(envelope) {
  const { manifest_checksum: _ignored, ...unsigned } = envelope
  return { ...unsigned, manifest_checksum: checksum(unsigned) }
}

function sampleCatalogEnvelope({ withAsset = false, releaseNumber = 4 } = {}) {
  const asset = {
    asset_id: randomUUID(),
    version_id: randomUUID(),
    variant: 'lg',
    media_type: 'image/webp',
    width: 800,
    height: 600,
    byte_size: 12_000,
    sha256: 'b'.repeat(64),
    url: 'https://media.example.test/variants/sku/lg.webp',
  }
  const taxonomy = {
    categories: [
      {
        id: 'equipment',
        name: 'Оборудование',
        icon: '🖥️',
        order: 0,
        subcategories: [{ id: 'pos', name: 'POS', order: 0 }],
      },
      {
        id: 'software',
        name: 'ПО',
        icon: '💾',
        order: 1,
        subcategories: [],
      },
    ],
  }
  const product = {
    id: 'sku-1',
    name: 'Касса',
    category: 'equipment',
    subcategory: 'pos',
    description: 'Описание',
    features: ['Фича'],
    gallery: withAsset
      ? [
          {
            asset_id: asset.asset_id,
            version_id: asset.version_id,
            variant: asset.variant,
            alt: 'Касса',
          },
        ]
      : [],
    price: 1000,
    stock: 3,
    inStock: true,
  }
  return finalizeEnvelope({
    release_id: randomUUID(),
    org_id: 'wcb',
    site_key: 'worldcashbox',
    environment: 'production',
    release_number: releaseNumber,
    renderer_contract: 'worldcashbox-catalog@1',
    entries: [
      {
        content_type: 'catalog.taxonomy',
        entry_key: 'catalog:taxonomy',
        schema_version: 1,
        revision_id: randomUUID(),
        payload_checksum: checksum(taxonomy),
        payload: taxonomy,
      },
      {
        content_type: 'product',
        entry_key: 'product:sku-1',
        schema_version: 1,
        revision_id: randomUUID(),
        payload_checksum: checksum(product),
        payload: product,
      },
    ],
    assets: withAsset ? [asset] : [],
    created_at: '2026-09-22T12:00:00Z',
  })
}

function signBody(body) {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
}

async function withStore(run) {
  const checkout = await mkdtemp(join(tmpdir(), 'wcb-cat-checkout-'))
  const storage = await mkdtemp(join(tmpdir(), 'wcb-cat-store-'))
  const contentStorage = await mkdtemp(join(tmpdir(), 'wcb-content-store-'))
  clearCmsCatalogPublicSnapshotCache()
  try {
    await run(storage, checkout, contentStorage)
  } finally {
    clearCmsCatalogPublicSnapshotCache()
    await rm(checkout, { recursive: true, force: true })
    await rm(storage, { recursive: true, force: true })
    await rm(contentStorage, { recursive: true, force: true })
  }
}

test('catalog public config requires pin + absolute storage outside content root', () => {
  assert.deepEqual(
    requireCmsCatalogPublicConfig({ CMS_CATALOG_PUBLIC_RENDER_MODE: 'legacy' }),
    { mode: 'legacy', releaseId: null, storageRoot: null },
  )
  assert.throws(
    () =>
      requireCmsCatalogPublicConfig({
        CMS_CATALOG_PUBLIC_RENDER_MODE: 'cms',
        CMS_CATALOG_PUBLIC_RELEASE_ID: 'not-a-uuid',
        CMS_CATALOG_RELEASE_STORAGE_ROOT: '/tmp/catalog',
      }),
    (error) => error.code === 'release_unavailable',
  )
})

test('isCmsCatalogWriteRetired only in cms mode', () => {
  assert.equal(isCmsCatalogWriteRetired({ CMS_CATALOG_PUBLIC_RENDER_MODE: 'cms' }), true)
  assert.equal(isCmsCatalogWriteRetired({ CMS_CATALOG_PUBLIC_RENDER_MODE: 'shadow' }), false)
  assert.equal(isCmsCatalogWriteRetired({ CMS_CATALOG_PUBLIC_RENDER_MODE: 'legacy' }), false)
})

test('mapCatalogReleaseToPublicModel maps taxonomy, products and gallery urls', () => {
  const envelope = sampleCatalogEnvelope({ withAsset: true })
  const model = mapCatalogReleaseToPublicModel(envelope)
  assert.equal(model.categories.length, 2)
  assert.equal(model.products.length, 1)
  assert.equal(model.products[0].id, 'sku-1')
  assert.equal(model.products[0].image, 'https://media.example.test/variants/sku/lg.webp')
  assert.deepEqual(model.products[0].images, [
    'https://media.example.test/variants/sku/lg.webp',
  ])
})

test('catalog preserves manual CMS order across product IDs', () => {
  const envelope = sampleCatalogEnvelope()
  const first = structuredClone(envelope.entries[1])
  first.entry_key = 'product:sku-9'
  first.payload.id = 'sku-9'
  envelope.entries.splice(1, 0, first)
  const model = mapCatalogReleaseToPublicModel(envelope)
  assert.deepEqual(model.products.map(product => product.id), ['sku-9', 'sku-1'])
})

test('home and category pins are independent and preserve unpinned order', () => {
  const envelope = sampleCatalogEnvelope()
  const entries = envelope.entries
  for (const id of ['sku-2', 'sku-3']) {
    const item = structuredClone(entries[1])
    item.entry_key = 'product:' + id
    item.payload.id = id
    entries.push(item)
  }
  entries[0].payload.showcase = {
    home: ['missing', 'sku-3'], categories: { equipment: ['sku-2'] },
  }
  const { products } = mapCatalogReleaseToPublicModel(envelope)
  const ids = rank => collapseProductsForCatalog(products, rank).map(p => p.id)
  assert.deepEqual(ids('homeRank'), ['sku-3', 'sku-1', 'sku-2'])
  assert.deepEqual(ids('categoryRank'), ['sku-2', 'sku-1', 'sku-3'])
  assert.deepEqual(ids(), ['sku-1', 'sku-2', 'sku-3'])
})

test('empty gallery maps without image fields', () => {
  const envelope = sampleCatalogEnvelope({ withAsset: false })
  const model = mapCatalogReleaseToPublicModel(envelope)
  assert.equal(model.products[0].image, undefined)
  assert.equal(model.products[0].images, undefined)
})

test('pinned catalog reader and atomic resolve modes', async () => {
  await withStore(async (storage, checkout, contentStorage) => {
    const envelope = sampleCatalogEnvelope({ withAsset: true })
    const body = Buffer.from(JSON.stringify(envelope))
    await receiveCatalogRelease({
      body,
      signature: signBody(body),
      secret,
      storageRoot: storage,
      checkoutRoot: checkout,
      contentSecret,
      contentStorageRoot: contentStorage,
    })

    const model = await readPinnedCatalogSnapshot({
      storageRoot: storage,
      releaseId: envelope.release_id,
      checkoutRoot: checkout,
    })
    assert.equal(model.release_id, envelope.release_id)
    assert.equal(model.products.length, 1)
    assert.equal(model.categories.length, 2)

    const events = []
    const envBase = {
      CMS_CATALOG_RELEASE_STORAGE_ROOT: storage,
      CMS_CATALOG_PUBLIC_RELEASE_ID: envelope.release_id,
      CMS_RELEASE_STORAGE_ROOT: contentStorage,
    }

    const legacy = await resolveCatalogPublicRenderSource({
      env: { CMS_CATALOG_PUBLIC_RENDER_MODE: 'legacy' },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(legacy.status, 'legacy')

    const shadow = await resolveCatalogPublicRenderSource({
      env: { ...envBase, CMS_CATALOG_PUBLIC_RENDER_MODE: 'shadow' },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(shadow.status, 'legacy')
    assert.equal(shadow.kind, 'legacy')

    const cms = await resolveCatalogPublicRenderSource({
      env: { ...envBase, CMS_CATALOG_PUBLIC_RENDER_MODE: 'cms' },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(cms.status, 'cms')
    assert.equal(cms.kind, 'cms')
    assert.equal(cms.model.products[0].id, 'sku-1')

    const fallback = await resolveCatalogPublicRenderSource({
      env: {
        ...envBase,
        CMS_CATALOG_PUBLIC_RENDER_MODE: 'cms',
        CMS_CATALOG_PUBLIC_RELEASE_ID: randomUUID(),
      },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(fallback.status, 'legacy_fallback')
    assert.equal(events.at(-1)?.reason, 'deployment_corrupt')
  })
})

test('corrupt catalog snapshot falls back to legacy', async () => {
  await withStore(async (storage, checkout, contentStorage) => {
    const envelope = sampleCatalogEnvelope()
    const body = Buffer.from(JSON.stringify(envelope))
    await receiveCatalogRelease({
      body,
      signature: signBody(body),
      secret,
      storageRoot: storage,
      checkoutRoot: checkout,
      contentSecret,
      contentStorageRoot: contentStorage,
    })
    await writeFile(
      join(storage, 'releases', `${envelope.release_id}.json`),
      '{"broken":true}',
      'utf8',
    )
    clearCmsCatalogPublicSnapshotCache()
    const source = await resolveCatalogPublicRenderSource({
      env: {
        CMS_CATALOG_PUBLIC_RENDER_MODE: 'cms',
        CMS_CATALOG_PUBLIC_RELEASE_ID: envelope.release_id,
        CMS_CATALOG_RELEASE_STORAGE_ROOT: storage,
        CMS_RELEASE_STORAGE_ROOT: contentStorage,
      },
      checkoutRoot: checkout,
      logFallback: () => undefined,
    })
    assert.equal(source.status, 'legacy_fallback')
  })
})

test('RELEASE_ID=active follows the latest delivered catalog release', async () => {
  await withStore(async (storage, checkout, contentStorage) => {
    const first = sampleCatalogEnvelope()
    const second = sampleCatalogEnvelope({ releaseNumber: 5 })
    for (const envelope of [first, second]) {
      const body = Buffer.from(JSON.stringify(envelope))
      await receiveCatalogRelease({
        body,
        signature: signBody(body),
        secret,
        storageRoot: storage,
        checkoutRoot: checkout,
        contentSecret,
        contentStorageRoot: contentStorage,
      })
    }
    const env = {
      CMS_CATALOG_PUBLIC_RENDER_MODE: 'cms',
      CMS_CATALOG_PUBLIC_RELEASE_ID: 'active',
      CMS_CATALOG_RELEASE_STORAGE_ROOT: storage,
      CMS_RELEASE_STORAGE_ROOT: contentStorage,
    }
    const config = requireCmsCatalogPublicConfig(env, checkout)
    assert.equal(config.releaseId, 'active')

    const events = []
    const source = await resolveCatalogPublicRenderSource({
      env,
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(source.status, 'cms')
    assert.equal(source.model.release_id, second.release_id)
    assert.equal(events.length, 0)

    // An explicit pin to an older release is still rejected.
    const stale = await resolveCatalogPublicRenderSource({
      env: { ...env, CMS_CATALOG_PUBLIC_RELEASE_ID: first.release_id },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(stale.status, 'legacy_fallback')
  })
})

test('RELEASE_ID=active without any delivered release falls back to legacy', async () => {
  await withStore(async (storage, checkout, contentStorage) => {
    const events = []
    const source = await resolveCatalogPublicRenderSource({
      env: {
        CMS_CATALOG_PUBLIC_RENDER_MODE: 'cms',
        CMS_CATALOG_PUBLIC_RELEASE_ID: 'active',
        CMS_CATALOG_RELEASE_STORAGE_ROOT: storage,
        CMS_RELEASE_STORAGE_ROOT: contentStorage,
      },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(source.status, 'legacy_fallback')
    assert.equal(events.at(-1)?.reason, 'deployment_corrupt')
  })
})
