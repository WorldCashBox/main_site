import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checksum } from '../lib/cms-release/canonical.ts'
import {
  receiveBlogRelease,
  requireBlogReleaseConfig,
} from '../lib/cms-blog-release/receiver.ts'
import { validateBlogReleaseEnvelope } from '../lib/cms-blog-release/validate.ts'
import {
  clearCmsBlogPublicSnapshotCache,
  isCmsBlogWriteRetired,
  mapBlogReleaseToPublicModel,
  readPinnedBlogSnapshot,
  resolveBlogPublicRenderSource,
} from '../lib/cms-blog-public/index.ts'

const secret = 'blog-test-secret-with-at-least-32-characters!'
const contentSecret = 'content-test-secret-with-at-least-32-characters!'
const catalogSecret = 'catalog-test-secret-with-at-least-32-characters!'

function finalizeEnvelope(envelope) {
  const { manifest_checksum: _ignored, ...unsigned } = envelope
  return { ...unsigned, manifest_checksum: checksum(unsigned) }
}

function sampleBlogEnvelope() {
  const payload = {
    slug: 'online-kassa',
    title: 'Онлайн-касса',
    description: 'Как выбрать онлайн-кассу',
    publishedAt: '2026-09-20',
    updatedAt: '2026-09-22',
    keywords: ['касса'],
    coverImage: 'https://media.example.test/cover.webp',
    coverImageFocusX: 25,
    coverImageFocusY: 60,
    sections: [
      { type: 'h2', content: 'Выбор кассы' },
      { type: 'ul', content: ['Первый пункт', 'Второй пункт'] },
    ],
    faq: [{ question: 'Что выбрать?', answer: 'Зависит от задач.' }],
  }
  return finalizeEnvelope({
    release_id: randomUUID(),
    org_id: 'wcb',
    site_key: 'worldcashbox',
    environment: 'production',
    release_number: 1,
    renderer_contract: 'worldcashbox-blog@1',
    entries: [
      {
        content_type: 'article',
        entry_key: 'article:online-kassa',
        schema_version: 1,
        revision_id: randomUUID(),
        payload_checksum: checksum(payload),
        payload,
      },
    ],
    assets: [],
    created_at: '2026-09-22T12:00:00Z',
  })
}

function signBody(body) {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
}

async function withStore(run) {
  const checkout = await mkdtemp(join(tmpdir(), 'wcb-blog-checkout-'))
  const storage = await mkdtemp(join(tmpdir(), 'wcb-blog-store-'))
  const contentStorage = await mkdtemp(join(tmpdir(), 'wcb-content-store-'))
  const catalogStorage = await mkdtemp(join(tmpdir(), 'wcb-catalog-store-'))
  clearCmsBlogPublicSnapshotCache()
  try {
    await run(storage, checkout, contentStorage, catalogStorage)
  } finally {
    clearCmsBlogPublicSnapshotCache()
    await rm(checkout, { recursive: true, force: true })
    await rm(storage, { recursive: true, force: true })
    await rm(contentStorage, { recursive: true, force: true })
    await rm(catalogStorage, { recursive: true, force: true })
  }
}

test('validates and maps worldcashbox-blog@1 articles', () => {
  const envelope = validateBlogReleaseEnvelope(sampleBlogEnvelope())
  const model = mapBlogReleaseToPublicModel(envelope)
  assert.equal(model.articles.length, 1)
  assert.deepEqual(model.articles[0].sections[1], {
    type: 'ul',
    content: ['Первый пункт', 'Второй пункт'],
  })
  assert.deepEqual(model.articles[0].coverImage?.focus, { x: 25, y: 60 })
})

test('blog receiver requires distinct secret and storage roots', async () => {
  await withStore(async (storage, checkout, contentStorage, catalogStorage) => {
    assert.throws(() =>
      requireBlogReleaseConfig(
        contentSecret,
        storage,
        checkout,
        contentSecret,
        catalogSecret,
        '',
        contentStorage,
        catalogStorage,
      ),
    )
    assert.throws(() =>
      requireBlogReleaseConfig(
        secret,
        contentStorage,
        checkout,
        contentSecret,
        catalogSecret,
        '',
        contentStorage,
        catalogStorage,
      ),
    )
  })
})

test('pinned blog reader resolves cms and falls back atomically', async () => {
  await withStore(async (storage, checkout, contentStorage, catalogStorage) => {
    const envelope = sampleBlogEnvelope()
    const body = Buffer.from(JSON.stringify(envelope))
    await receiveBlogRelease({
      body,
      signature: signBody(body),
      secret,
      storageRoot: storage,
      checkoutRoot: checkout,
      contentSecret,
      catalogSecret,
      contentStorageRoot: contentStorage,
      catalogStorageRoot: catalogStorage,
    })

    const model = await readPinnedBlogSnapshot({
      storageRoot: storage,
      releaseId: envelope.release_id,
      checkoutRoot: checkout,
    })
    assert.equal(model.articles[0].slug, 'online-kassa')

    const env = {
      CMS_BLOG_PUBLIC_RENDER_MODE: 'cms',
      CMS_BLOG_PUBLIC_RELEASE_ID: envelope.release_id,
      CMS_BLOG_RELEASE_STORAGE_ROOT: storage,
      CMS_RELEASE_STORAGE_ROOT: contentStorage,
      CMS_CATALOG_RELEASE_STORAGE_ROOT: catalogStorage,
    }
    const source = await resolveBlogPublicRenderSource({
      env,
      checkoutRoot: checkout,
      logFallback: () => undefined,
    })
    assert.equal(source.kind, 'cms')

    await writeFile(
      join(storage, 'releases', `${envelope.release_id}.json`),
      '{"broken":true}',
      'utf8',
    )
    clearCmsBlogPublicSnapshotCache()
    const fallback = await resolveBlogPublicRenderSource({
      env,
      checkoutRoot: checkout,
      logFallback: () => undefined,
    })
    assert.equal(fallback.status, 'legacy_fallback')
  })
})

test('legacy writer retires only in cms mode', () => {
  assert.equal(isCmsBlogWriteRetired({ CMS_BLOG_PUBLIC_RENDER_MODE: 'cms' }), true)
  assert.equal(isCmsBlogWriteRetired({ CMS_BLOG_PUBLIC_RENDER_MODE: 'shadow' }), false)
  assert.equal(isCmsBlogWriteRetired({ CMS_BLOG_PUBLIC_RENDER_MODE: 'legacy' }), false)
})
