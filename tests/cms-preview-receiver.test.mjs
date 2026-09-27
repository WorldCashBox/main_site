import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checksum, receivePreview, validateSnapshot } from '../lib/cms-preview-receiver.ts'

const secret = 'preview-test-secret-with-at-least-32-characters'
const rendererBuild = 'a'.repeat(40)

function sample(now = Date.now()) {
  const payload = { hero: {
    eyebrow: 'Тест', title_line_1: 'Кассовое оборудование', title_line_2: 'и POS-системы',
    lead: 'Продажа и настройка', supporting_line: 'Полная интеграция',
    primary_cta_label: 'Получить консультацию', secondary_cta_label: 'Смотреть каталог',
    benefits: [
      { key: 'equipment_selection', text: 'Подбор' },
      { key: 'one_stop_solution', text: 'Одно окно' },
      { key: 'turnkey_integration', text: 'Под ключ' },
    ],
  } }
  const baseline = { renderer_build: rendererBuild, non_editorial_slots: 'site-local-live' }
  const snapshot = {
    preview_id: randomUUID(), org_id: 'wcb', site_key: 'worldcashbox',
    environment: 'preview', renderer_contract: 'worldcashbox@1', route: '/',
    revision_id: randomUUID(), baseline, baseline_checksum: checksum(baseline),
    payload, payload_checksum: checksum(payload),
    expires_at: new Date(now + 600_000).toISOString(),
  }
  return { ...snapshot, snapshot_checksum: checksum(snapshot) }
}

function signed(snapshot) {
  const body = Buffer.from(JSON.stringify(snapshot))
  return [body, `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`]
}

test('receiver stores once and acknowledges identical replay', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wcb-preview-test-'))
  try {
    const [body, signature] = signed(sample())
    const first = await receivePreview(body, signature, secret, dir, rendererBuild)
    const second = await receivePreview(body, signature, secret, dir, rendererBuild)
    assert.equal(first.replay, false)
    assert.equal(second.replay, true)
    assert.equal(first.preview_id, second.preview_id)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('receiver rejects changed replay without replacing existing snapshot', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wcb-preview-test-'))
  try {
    const original = sample()
    const [body, signature] = signed(original)
    await receivePreview(body, signature, secret, dir, rendererBuild)
    const modified = structuredClone(original)
    modified.payload.hero.lead = 'Другой текст'
    modified.payload_checksum = checksum(modified.payload)
    const { snapshot_checksum: _old, ...unsigned } = modified
    modified.snapshot_checksum = checksum(unsigned)
    const [changedBody, changedSignature] = signed(modified)
    await assert.rejects(receivePreview(changedBody, changedSignature, secret, dir, rendererBuild),
      { code: 'preview_replay_conflict' })
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('receiver fails closed on tampering, audience, schema, expiry and size', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wcb-preview-test-'))
  try {
    const snapshot = sample()
    const [body, signature] = signed(snapshot)
    await assert.rejects(receivePreview(body, 'sha256=' + '0'.repeat(64), secret, dir, rendererBuild),
      { code: 'invalid_signature' })
    for (const mutation of [
      (s) => { s.org_id = 'other' },
      (s) => { s.renderer_contract = 'worldcashbox@2' },
      (s) => { s.payload.hero.benefits[0].key = 'arbitrary' },
      (s) => { s.payload.hero.lead = 'tampered' },
      (s) => { s.expires_at = new Date(Date.now() - 1000).toISOString() },
    ]) {
      const invalid = structuredClone(snapshot)
      mutation(invalid)
      assert.throws(() => validateSnapshot(invalid, rendererBuild))
    }
    assert.throws(() => validateSnapshot(snapshot, 'b'.repeat(40)),
      { code: 'baseline_mismatch' })
    const oversized = Buffer.alloc(256 * 1024 + 1)
    await assert.rejects(receivePreview(oversized, signature, secret, dir, rendererBuild),
      { code: 'snapshot_too_large' })
  } finally { await rm(dir, { recursive: true, force: true }) }
})

function sampleV2(now = Date.now()) {
  const payload = { hero: {
    eyebrow: 'Тест', title_line_1: 'Кассовое оборудование', title_line_2: 'и POS-системы',
    lead: 'Продажа и настройка', supporting_line: 'Полная интеграция',
    primary_cta_label: 'Получить консультацию', secondary_cta_label: 'Смотреть каталог',
    benefits: [
      { key: 'equipment_selection', text: 'Подбор' },
      { key: 'one_stop_solution', text: 'Одно окно' },
      { key: 'turnkey_integration', text: 'Под ключ' },
    ],
    media: {
      left: { src: 'https://media.test/left.webp', alt: 'Кассовое оборудование' },
      right: { src: 'https://media.test/right.webp', alt: 'POS-система' },
    },
  } }
  const baseline = { renderer_build: rendererBuild, non_editorial_slots: 'site-local-live' }
  const snapshot = {
    preview_id: randomUUID(), org_id: 'wcb', site_key: 'worldcashbox',
    environment: 'preview', renderer_contract: 'worldcashbox@2', route: '/',
    revision_id: randomUUID(), baseline, baseline_checksum: checksum(baseline),
    payload, payload_checksum: checksum(payload),
    expires_at: new Date(now + 600_000).toISOString(),
  }
  return { ...snapshot, snapshot_checksum: checksum(snapshot) }
}

test('receiver accepts worldcashbox@2 hero with resolved media urls', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wcb-preview-test-'))
  try {
    const [body, signature] = signed(sampleV2())
    const first = await receivePreview(body, signature, secret, dir, rendererBuild)
    assert.equal(first.replay, false)
    const invalidMedia = sampleV2()
    invalidMedia.payload.hero.media.left.src = '/relative.webp'
    invalidMedia.payload_checksum = checksum(invalidMedia.payload)
    const { snapshot_checksum: _old, ...unsigned } = invalidMedia
    invalidMedia.snapshot_checksum = checksum(unsigned)
    assert.throws(() => validateSnapshot(invalidMedia, rendererBuild), { code: 'invalid_payload' })
  } finally { await rm(dir, { recursive: true, force: true }) }
})

function sampleBlog(now = Date.now()) {
  const slug = 'kak-podklyuchit-ofd'
  const payload = {
    article: {
      slug,
      title: 'Как подключить ОФД',
      description: 'Пошаговая инструкция по подключению ОФД к онлайн-кассе.',
      publishedAt: '2026-06-10',
      updatedAt: '2026-09-22',
      keywords: ['офд', 'онлайн-касса'],
      sections: [
        { type: 'p', content: 'Первый абзац статьи.' },
        { type: 'h2', content: 'Шаг 1' },
        { type: 'ul', content: ['Выберите оператора', 'Заключите договор'] },
      ],
      faq: [
        {
          question: 'Можно ли без договора?',
          answer: 'Нет. Договор с ОФД обязателен.',
        },
      ],
    },
  }
  const baseline = { renderer_build: rendererBuild, non_editorial_slots: 'site-local-live' }
  const snapshot = {
    preview_id: randomUUID(), org_id: 'wcb', site_key: 'worldcashbox',
    environment: 'preview', renderer_contract: 'worldcashbox-blog@1',
    route: `/blog/${slug}`,
    revision_id: randomUUID(), baseline, baseline_checksum: checksum(baseline),
    payload, payload_checksum: checksum(payload),
    expires_at: new Date(now + 600_000).toISOString(),
  }
  return { ...snapshot, snapshot_checksum: checksum(snapshot) }
}

test('receiver accepts worldcashbox-blog@1 article preview', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wcb-preview-test-'))
  try {
    const [body, signature] = signed(sampleBlog())
    const first = await receivePreview(body, signature, secret, dir, rendererBuild)
    assert.equal(first.replay, false)
    const invalid = sampleBlog()
    invalid.route = '/blog/other-slug'
    invalid.payload_checksum = checksum(invalid.payload)
    const { snapshot_checksum: _old, ...unsigned } = invalid
    invalid.snapshot_checksum = checksum(unsigned)
    assert.throws(() => validateSnapshot(invalid, rendererBuild), { code: 'invalid_payload' })
  } finally { await rm(dir, { recursive: true, force: true }) }
})
