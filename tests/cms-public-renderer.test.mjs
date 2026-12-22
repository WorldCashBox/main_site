import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checksum, receiveRelease } from '../lib/cms-release/receiver.ts'
import {
  clearCmsPublicSnapshotCache,
  isCmsPublicWriteRetired,
  isPlaceholderAsset,
  mapReleaseToPublicModel,
  PLACEHOLDER_BANNER_SHA256,
  readPinnedPublicSnapshot,
  requireCmsPublicConfig,
  resolvePublicImageUrl,
  resolvePublicRenderSource,
} from '../lib/cms-public/index.ts'

const secret = 'release-test-secret-with-at-least-32-characters!!'

function heroPayload(media) {
  return {
    hero: {
      eyebrow: 'Тест',
      title_line_1: 'Кассовое оборудование',
      title_line_2: 'и POS-системы',
      lead: 'Продажа и настройка',
      supporting_line: 'Полная интеграция',
      primary_cta_label: 'Получить консультацию',
      secondary_cta_label: 'Смотреть каталог',
      benefits: [
        { key: 'equipment_selection', text: 'Подбор' },
        { key: 'one_stop_solution', text: 'Одно окно' },
        { key: 'turnkey_integration', text: 'Под ключ' },
      ],
      media,
    },
  }
}

function mediaRef(asset, alt) {
  return {
    asset_id: asset.asset_id,
    version_id: asset.version_id,
    variant: asset.variant,
    alt,
  }
}

function finalizeEnvelope(envelope) {
  const { manifest_checksum: _ignored, ...unsigned } = envelope
  return { ...unsigned, manifest_checksum: checksum(unsigned) }
}

function sampleBundle({ placeholder = false, releaseNumber = 2, title = 'Первая' } = {}) {
  const real = {
    asset_id: randomUUID(),
    version_id: randomUUID(),
    variant: 'lg',
    media_type: 'image/webp',
    width: 1200,
    height: 800,
    byte_size: 42_000,
    sha256: 'a'.repeat(64),
    url: 'https://media.example.test/variants/home/lg.webp',
  }
  const placeholderAsset = {
    asset_id: randomUUID(),
    version_id: randomUUID(),
    variant: 'original',
    media_type: 'image/png',
    width: 1,
    height: 1,
    byte_size: 68,
    sha256: PLACEHOLDER_BANNER_SHA256,
    url: 'https://media.example.test/variants/placeholder.png',
  }
  const promoAsset = placeholder ? placeholderAsset : real
  const home = heroPayload({
    left: mediaRef(real, 'Кассовое оборудование'),
    right: mediaRef(real, 'POS-система'),
  })
  const promotions = [
    {
      id: 2,
      title: 'Вторая',
      description: 'Описание 2',
      date: '2026-09-01T00:00:00Z',
      validUntil: '2026-10-01T00:00:00Z',
      badge: 'B',
      image: '/images/2.webp',
      productName: '',
      order: 1,
      media: mediaRef(promoAsset, 'Вторая'),
    },
    {
      id: 1,
      title,
      description: 'Описание 1',
      date: '2026-09-01T00:00:00Z',
      validUntil: '2026-10-01T00:00:00Z',
      badge: 'A',
      image: '/images/1.webp',
      productName: 'Товар',
      order: 0,
      media: mediaRef(promoAsset, 'Первая'),
    },
  ]
  const assets = placeholder ? [real, placeholderAsset] : [real]
  return finalizeEnvelope({
    release_id: randomUUID(),
    org_id: 'wcb',
    site_key: 'worldcashbox',
    environment: 'production',
    release_number: releaseNumber,
    renderer_contract: 'worldcashbox@2',
    entries: [
      {
        content_type: 'page.home',
        entry_key: 'route:/',
        schema_version: 2,
        revision_id: randomUUID(),
        payload_checksum: checksum(home),
        payload: home,
      },
      ...promotions.map((payload) => ({
        content_type: 'promotion',
        entry_key: `promotion:${payload.id}`,
        schema_version: 1,
        revision_id: randomUUID(),
        payload_checksum: checksum(payload),
        payload,
      })),
    ],
    assets,
    created_at: '2026-09-21T12:00:00Z',
  })
}

function signBody(body) {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
}

async function withStore(run) {
  clearCmsPublicSnapshotCache()
  const checkout = await mkdtemp(join(tmpdir(), 'wcb-public-checkout-'))
  const storage = await mkdtemp(join(tmpdir(), 'wcb-public-store-'))
  try {
    return await run(storage, checkout)
  } finally {
    clearCmsPublicSnapshotCache()
    await rm(storage, { recursive: true, force: true })
    await rm(checkout, { recursive: true, force: true })
  }
}

test('placeholder mapping returns empty image for known 1x1 descriptor', () => {
  const asset = {
    asset_id: randomUUID(),
    version_id: randomUUID(),
    variant: 'original',
    media_type: 'image/png',
    width: 1,
    height: 1,
    byte_size: 68,
    sha256: PLACEHOLDER_BANNER_SHA256,
    url: 'https://media.example.test/placeholder.png',
  }
  assert.equal(isPlaceholderAsset(asset), true)
  assert.equal(resolvePublicImageUrl(asset), '')
})

test('mapReleaseToPublicModel orders promotions and maps hero media', () => {
  const envelope = sampleBundle({ placeholder: true })
  const model = mapReleaseToPublicModel(envelope)
  assert.equal(model.promotions.length, 2)
  assert.deepEqual(
    model.promotions.map((p) => p.id),
    [1, 2],
  )
  assert.equal(model.promotions[0].image, '')
  assert.equal(model.hero.media.left.src, 'https://media.example.test/variants/home/lg.webp')
  assert.equal(model.hero.title_line_1, 'Кассовое оборудование')
})

test('requireCmsPublicConfig defaults to legacy and rejects bad pin', () => {
  assert.deepEqual(requireCmsPublicConfig({}), {
    mode: 'legacy',
    releaseId: null,
    storageRoot: null,
  })
  assert.throws(() =>
    requireCmsPublicConfig({
      CMS_PUBLIC_RENDER_MODE: 'cms',
      CMS_PUBLIC_RELEASE_ID: 'not-a-uuid',
      CMS_RELEASE_STORAGE_ROOT: '/tmp/outside',
    }),
  )
  assert.equal(isCmsPublicWriteRetired({ CMS_PUBLIC_RENDER_MODE: 'cms' }), true)
  assert.equal(isCmsPublicWriteRetired({ CMS_PUBLIC_RENDER_MODE: 'legacy' }), false)
})

test('public reader follows the active delivered release', async () => {
  await withStore(async (storage, checkout) => {
    const envelope = sampleBundle()
    const body = Buffer.from(JSON.stringify(envelope))
    await receiveRelease({
      body,
      signature: signBody(body),
      secret,
      storageRoot: storage,
      checkoutRoot: checkout,
    })

    const model = await readPinnedPublicSnapshot({
      storageRoot: storage,
      releaseId: envelope.release_id,
      checkoutRoot: checkout,
    })
    assert.equal(model.release_id, envelope.release_id)
    assert.equal(model.promotions.length, 2)

    const followed = await readPinnedPublicSnapshot({
      storageRoot: storage,
      releaseId: randomUUID(),
      checkoutRoot: checkout,
    })
    assert.equal(followed.release_id, envelope.release_id)
  })
})

test('resolvePublicRenderSource is atomic across modes and falls back safely', async () => {
  await withStore(async (storage, checkout) => {
    const envelope = sampleBundle({ placeholder: true })
    const body = Buffer.from(JSON.stringify(envelope))
    await receiveRelease({
      body,
      signature: signBody(body),
      secret,
      storageRoot: storage,
      checkoutRoot: checkout,
    })

    const events = []
    const envBase = {
      CMS_RELEASE_STORAGE_ROOT: storage,
      CMS_PUBLIC_RELEASE_ID: envelope.release_id,
    }

    const legacy = await resolvePublicRenderSource({
      env: { CMS_PUBLIC_RENDER_MODE: 'legacy' },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(legacy.status, 'legacy')
    assert.equal(legacy.kind, 'legacy')

    const shadow = await resolvePublicRenderSource({
      env: { ...envBase, CMS_PUBLIC_RENDER_MODE: 'shadow' },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(shadow.status, 'legacy')
    assert.equal(shadow.kind, 'legacy')

    const cms = await resolvePublicRenderSource({
      env: { ...envBase, CMS_PUBLIC_RENDER_MODE: 'cms' },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(cms.status, 'cms')
    assert.equal(cms.kind, 'cms')
    assert.equal(cms.model.promotions.length, 2)

    const followWithoutPin = await resolvePublicRenderSource({
      env: {
        CMS_PUBLIC_RENDER_MODE: 'cms',
        CMS_RELEASE_STORAGE_ROOT: storage,
      },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(followWithoutPin.status, 'cms')
    assert.equal(followWithoutPin.model.release_id, envelope.release_id)

    const stalePin = await resolvePublicRenderSource({
      env: {
        CMS_PUBLIC_RENDER_MODE: 'cms',
        CMS_PUBLIC_RELEASE_ID: randomUUID(),
        CMS_RELEASE_STORAGE_ROOT: storage,
      },
      checkoutRoot: checkout,
      logFallback: (e) => events.push(e),
    })
    assert.equal(stalePin.status, 'cms')
    assert.equal(stalePin.kind, 'cms')
    assert.equal(stalePin.model.release_id, envelope.release_id)
    assert.equal(events.length, 0)
  })
})

test('cms mode shows a newly delivered promotion without changing the pin', async () => {
  await withStore(async (storage, checkout) => {
    const first = sampleBundle({ title: 'Эвотор 6 за 100 ₽' })
    const second = sampleBundle({
      releaseNumber: 3,
      title: 'Эвотор 6 за 3500 ₽',
    })
    for (const envelope of [first, second]) {
      const body = Buffer.from(JSON.stringify(envelope))
      await receiveRelease({
        body,
        signature: signBody(body),
        secret,
        storageRoot: storage,
        checkoutRoot: checkout,
      })
    }

    const source = await resolvePublicRenderSource({
      env: {
        CMS_PUBLIC_RENDER_MODE: 'cms',
        CMS_PUBLIC_RELEASE_ID: first.release_id,
        CMS_RELEASE_STORAGE_ROOT: storage,
      },
      checkoutRoot: checkout,
      logFallback: () => undefined,
    })
    assert.equal(source.status, 'cms')
    assert.equal(source.kind, 'cms')
    assert.equal(source.model.release_id, second.release_id)
    assert.equal(source.model.promotions[0].title, 'Эвотор 6 за 3500 ₽')
  })
})

test('corrupt snapshot body cannot bypass envelope validation via public reader', async () => {
  await withStore(async (storage, checkout) => {
    const envelope = sampleBundle()
    const body = Buffer.from(JSON.stringify(envelope))
    await receiveRelease({
      body,
      signature: signBody(body),
      secret,
      storageRoot: storage,
      checkoutRoot: checkout,
    })
    await writeFile(
      join(storage, 'releases', `${envelope.release_id}.json`),
      '{"not":"a valid envelope"}',
      { flag: 'w' },
    )
    clearCmsPublicSnapshotCache()
    await assert.rejects(
      () =>
        readPinnedPublicSnapshot({
          storageRoot: storage,
          releaseId: envelope.release_id,
          checkoutRoot: checkout,
        }),
      (error) =>
        error.code === 'deployment_corrupt' || error.code === 'invalid_snapshot',
    )
  })
})
