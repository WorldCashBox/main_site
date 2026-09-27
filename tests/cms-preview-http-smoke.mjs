import assert from 'node:assert/strict'
import { createHash, createHmac, randomUUID } from 'node:crypto'

const origin = process.env.CMS_PREVIEW_SMOKE_ORIGIN
const secret = process.env.CMS_PREVIEW_DELIVERY_SECRET
const build = process.env.CMS_PREVIEW_RENDERER_BUILD
if (!origin || !secret || !/^[0-9a-f]{40}$/i.test(build || '')) {
  throw new Error('CMS preview smoke environment is incomplete')
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`
  }
  return JSON.stringify(value)
}

function checksum(value) {
  return `sha256:${createHash('sha256').update(canonical(value), 'utf8').digest('hex')}`
}

const previewId = randomUUID()
const expires = new Date(Date.now() + 9 * 60_000)
const payload = {
  hero: {
    eyebrow: 'CMS PREVIEW TEST', title_line_1: 'ТЕСТ ПРЕДПРОСМОТРА', title_line_2: 'НА VPS',
    lead: 'Изолированная проверка сохранённого снимка.', supporting_line: 'Не публикуется.',
    primary_cta_label: 'Открыть', secondary_cta_label: 'Назад',
    benefits: [
      { key: 'equipment_selection', text: 'Подбор' },
      { key: 'one_stop_solution', text: 'Решение' },
      { key: 'turnkey_integration', text: 'Интеграция' },
    ],
    media: {
      left: { src: 'https://media.test/left.webp', alt: 'Кассовое оборудование' },
      right: { src: 'https://media.test/right.webp', alt: 'POS-система' },
    },
  },
}
const baseline = { renderer_build: build, non_editorial_slots: 'site-local-live' }
const unsigned = {
  preview_id: previewId, org_id: 'wcb', site_key: 'worldcashbox', environment: 'preview',
  renderer_contract: 'worldcashbox@2', route: '/', revision_id: randomUUID(), baseline,
  baseline_checksum: checksum(baseline), payload, payload_checksum: checksum(payload),
  expires_at: expires.toISOString(),
}
const snapshot = { ...unsigned, snapshot_checksum: checksum(unsigned) }
const body = Buffer.from(JSON.stringify(snapshot))
const signature = createHmac('sha256', secret).update(body).digest('hex')
const received = await fetch(`${origin}/api/cms-preview/receive`, {
  method: 'POST', body, headers: {
    'Content-Type': 'application/json', 'X-WCB-Preview-Signature': `sha256=${signature}`,
  },
})
assert.equal(received.status, 201, await received.text())

const claims = {
  aud: 'worldcashbox-preview', org_id: 'wcb', site_key: 'worldcashbox', preview_id: previewId,
  renderer_build: build, exp: Math.floor(expires.getTime() / 1000),
}
const encoded = Buffer.from(JSON.stringify(claims)).toString('base64url')
const urlKey = createHmac('sha256', secret).update('preview-url:v1').digest()
const mac = createHmac('sha256', urlKey).update(encoded).digest('base64url')
const token = `${encoded}.${mac}`

const publicResponse = await fetch(origin)
assert.equal(publicResponse.status, 200)
const publicHtml = await publicResponse.text()
assert.equal(publicHtml.includes('ТЕСТ ПРЕДПРОСМОТРА'), false)

const previewResponse = await fetch(`${origin}/cms-preview/${previewId}`)
assert.equal(previewResponse.status, 200)
assert.equal(previewResponse.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive')
assert.equal(previewResponse.headers.get('cache-control'), 'private, no-store')

const session = await fetch(`${origin}/api/cms-preview/session`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ preview_id: previewId, token }),
})
assert.equal(session.status, 200, await session.text())
const cookie = session.headers.get('set-cookie')?.split(';', 1)[0]
assert.ok(cookie?.startsWith('wcb_cms_preview='))
const authenticated = await fetch(`${origin}/cms-preview/${previewId}`, { headers: { Cookie: cookie } })
assert.equal(authenticated.status, 200)
const previewHtml = await authenticated.text()
assert.equal(previewHtml.includes('ТЕСТ ПРЕДПРОСМОТРА'), true)
assert.equal(/mc\.yandex\.ru|googletagmanager\.com/.test(previewHtml), false)
console.log(`Preview HTTP smoke passed: ${previewId}`)
