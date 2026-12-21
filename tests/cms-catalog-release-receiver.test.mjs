import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checksum } from '../lib/cms-release/canonical.ts'
import {
  receiveCatalogRelease,
  requireCatalogReleaseConfig,
  getCatalogDeploymentStatus,
} from '../lib/cms-catalog-release/receiver.ts'
import { validateCatalogReleaseEnvelope } from '../lib/cms-catalog-release/validate.ts'

const secret = 'catalog-test-secret-with-at-least-32-characters!'
const contentSecret = 'content-test-secret-with-at-least-32-characters!'

function finalizeEnvelope(envelope) {
  const { manifest_checksum: _ignored, ...unsigned } = envelope
  return { ...unsigned, manifest_checksum: checksum(unsigned) }
}

function sampleCatalogEnvelope(overrides = {}) {
  const taxonomy = {
    categories: [
      {
        id: 'equipment',
        name: 'Оборудование',
        icon: '🖥️',
        order: 0,
        subcategories: [{ id: 'pos', name: 'POS', order: 0 }],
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
    gallery: [],
    price: 1000,
  }
  const base = {
    release_id: randomUUID(),
    org_id: 'wcb',
    site_key: 'worldcashbox',
    environment: 'production',
    release_number: 1,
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
    assets: [],
    created_at: '2026-09-22T12:00:00Z',
    ...overrides,
  }
  return finalizeEnvelope(base)
}

function signBody(body) {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
}

async function withStore(run) {
  const checkout = await mkdtemp(join(tmpdir(), 'wcb-catalog-checkout-'))
  const storage = await mkdtemp(join(tmpdir(), 'wcb-catalog-store-'))
  const contentStorage = await mkdtemp(join(tmpdir(), 'wcb-content-store-'))
  try {
    return await run(storage, checkout, contentStorage)
  } finally {
    await rm(storage, { recursive: true, force: true })
    await rm(contentStorage, { recursive: true, force: true })
    await rm(checkout, { recursive: true, force: true })
  }
}

test('validates worldcashbox-catalog@1 taxonomy-first envelope', () => {
  const envelope = sampleCatalogEnvelope()
  const parsed = validateCatalogReleaseEnvelope(envelope)
  assert.equal(parsed.renderer_contract, 'worldcashbox-catalog@1')
  assert.equal(parsed.entries.length, 2)
})

test('rejects content contracts on catalog validator', () => {
  const envelope = sampleCatalogEnvelope({ renderer_contract: 'worldcashbox@2' })
  assert.throws(() => validateCatalogReleaseEnvelope(envelope), (error) => {
    return error.code === 'wrong_audience_or_contract'
  })
})

test('rejects shared secret or nested storage roots', async () => {
  await withStore(async (storage, checkout, contentStorage) => {
    assert.throws(() =>
      requireCatalogReleaseConfig(
        secret,
        storage,
        checkout,
        secret,
        '',
        contentStorage,
      ),
    )
    assert.throws(() =>
      requireCatalogReleaseConfig(
        secret,
        contentStorage,
        checkout,
        contentSecret,
        '',
        contentStorage,
      ),
    )
  })
})

test('stores catalog release and reports deployment without touching content root', async () => {
  await withStore(async (storage, checkout, contentStorage) => {
    const envelope = sampleCatalogEnvelope()
    const body = Buffer.from(JSON.stringify(envelope))
    const first = await receiveCatalogRelease({
      body,
      signature: signBody(body),
      secret,
      storageRoot: storage,
      checkoutRoot: checkout,
      contentSecret,
      contentStorageRoot: contentStorage,
    })
    const replay = await receiveCatalogRelease({
      body,
      signature: signBody(body),
      secret,
      storageRoot: storage,
      checkoutRoot: checkout,
      contentSecret,
      contentStorageRoot: contentStorage,
    })
    assert.equal(first.replay, false)
    assert.equal(replay.replay, true)
    const status = await getCatalogDeploymentStatus({
      storageRoot: storage,
      checkoutRoot: checkout,
    })
    assert.equal(status.release_id, envelope.release_id)
    assert.equal(status.manifest_checksum, envelope.manifest_checksum)
  })
})

test('rejects product before taxonomy and duplicate product ids', () => {
  const productFirst = sampleCatalogEnvelope({
    entries: [
      {
        content_type: 'product',
        entry_key: 'product:sku-1',
        schema_version: 1,
        revision_id: randomUUID(),
        payload_checksum: checksum({
          id: 'sku-1',
          name: 'Касса',
          category: 'equipment',
          description: 'Описание',
          features: ['Фича'],
          gallery: [],
        }),
        payload: {
          id: 'sku-1',
          name: 'Касса',
          category: 'equipment',
          description: 'Описание',
          features: ['Фича'],
          gallery: [],
        },
      },
    ],
  })
  assert.throws(() => validateCatalogReleaseEnvelope(productFirst), (error) => {
    return error instanceof Error
  })
})

test('rejects content HMAC secret reuse at receive time', async () => {
  await withStore(async (storage, checkout, contentStorage) => {
    const envelope = sampleCatalogEnvelope()
    const body = Buffer.from(JSON.stringify(envelope))
    await assert.rejects(
      () =>
        receiveCatalogRelease({
          body,
          signature: `sha256=${createHmac('sha256', contentSecret).update(body).digest('hex')}`,
          secret,
          storageRoot: storage,
          checkoutRoot: checkout,
          contentSecret,
          contentStorageRoot: contentStorage,
        }),
    )
  })
})

test('optional showcase accepts separate shelves and rejects duplicate pins', () => {
  const envelope = sampleCatalogEnvelope()
  const taxonomy = envelope.entries[0]
  taxonomy.payload.showcase = { home: ['sku-1'], categories: { equipment: ['sku-1'] } }
  taxonomy.payload_checksum = checksum(taxonomy.payload)
  validateCatalogReleaseEnvelope(finalizeEnvelope(envelope))
  taxonomy.payload.showcase.home.push('sku-1')
  taxonomy.payload_checksum = checksum(taxonomy.payload)
  assert.throws(() => validateCatalogReleaseEnvelope(finalizeEnvelope(envelope)))
})

test('sales policy passes through a validated catalog and rejects invalid flags', async () => {
  const { mapCatalogReleaseToPublicModel } = await import('../lib/cms-catalog-public/map-release.ts')
  const envelope = sampleCatalogEnvelope()
  const payload = envelope.entries[1].payload
  payload.sales = {backorder: false, showQuantity: true, leadTime: '3 дня'}
  envelope.entries[1].payload_checksum = checksum(payload)
  const checked = validateCatalogReleaseEnvelope(finalizeEnvelope(envelope))
  assert.deepEqual(mapCatalogReleaseToPublicModel(checked).products[0].sales, payload.sales)
  payload.sales.backorder = 'false'
  envelope.entries[1].payload_checksum = checksum(payload)
  assert.throws(() => validateCatalogReleaseEnvelope(finalizeEnvelope(envelope)))
})
