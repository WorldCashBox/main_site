import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { checksum } from '../lib/cms-preview-receiver.ts'
import { DEFAULT_HERO_COPY } from '../lib/cms-hero.ts'

const origin = process.env.CMS_PREVIEW_SMOKE_ORIGIN || 'http://localhost:3037'
const secret = process.env.CMS_PREVIEW_DELIVERY_SECRET || 'local-preview-test-secret-with-32-plus-characters'
const build = process.env.CMS_PREVIEW_RENDERER_BUILD || 'a'.repeat(40)
const previewId = randomUUID()
const expires = new Date(Date.now() + 9 * 60_000)
const payload = {
  hero: {
    ...DEFAULT_HERO_COPY,
    title_line_1: 'ТЕСТ ПРЕДПРОСМОТРА',
    media: {
      left: { src: 'https://media.test/left.webp', alt: 'Кассовое оборудование' },
      right: { src: 'https://media.test/right.webp', alt: 'POS-система' },
    },
  },
}
const baseline = { renderer_build: build, non_editorial_slots: 'site-local-live' }
const unsigned = {
  preview_id: previewId, org_id: 'wcb', site_key: 'worldcashbox',
  environment: 'preview', renderer_contract: 'worldcashbox@2', route: '/',
  revision_id: randomUUID(), baseline, baseline_checksum: checksum(baseline),
  payload, payload_checksum: checksum(payload), expires_at: expires.toISOString(),
}
const snapshot = { ...unsigned, snapshot_checksum: checksum(unsigned) }
const body = Buffer.from(JSON.stringify(snapshot))
const signature = createHmac('sha256', secret).update(body).digest('hex')
const receiver = await fetch(`${origin}/api/cms-preview/receive`, {
  method: 'POST', body, headers: {
    'Content-Type': 'application/json', 'X-WCB-Preview-Signature': `sha256=${signature}`,
  },
})
assert.equal(receiver.status, 201, await receiver.text())
const claims = {
  aud: 'worldcashbox-preview', org_id: 'wcb', site_key: 'worldcashbox',
  preview_id: previewId, renderer_build: build, exp: Math.floor(expires.getTime() / 1000),
}
const encoded = Buffer.from(JSON.stringify(claims)).toString('base64url')
const urlKey = createHmac('sha256', secret).update('preview-url:v1').digest()
const mac = createHmac('sha256', urlKey).update(encoded).digest('base64url')
const previewUrl = `${origin}/cms-preview/${previewId}#${encoded}.${mac}`
const publicResponse = await fetch(origin)
assert.equal(publicResponse.status, 200)
const publicHtml = await publicResponse.text()
assert.equal(publicHtml.includes('ТЕСТ ПРЕДПРОСМОТРА'), false)
assert.equal(publicHtml.includes(DEFAULT_HERO_COPY.title_line_1), true)
assert.equal(publicHtml.includes(DEFAULT_HERO_COPY.primary_cta_label), true)
const previewResponse = await fetch(`${origin}/cms-preview/${previewId}`)
assert.equal(previewResponse.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive')
assert.equal(previewResponse.headers.get('cache-control'), 'private, no-store')
const sessionResponse = await fetch(`${origin}/api/cms-preview/session`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ preview_id: previewId, token: `${encoded}.${mac}` }),
})
assert.equal(sessionResponse.status, 200, await sessionResponse.text())
const cookie = sessionResponse.headers.get('set-cookie')?.split(';', 1)[0]
assert.ok(cookie?.startsWith('wcb_cms_preview='))
const authenticatedPreview = await fetch(`${origin}/cms-preview/${previewId}`, {
  headers: { Cookie: cookie },
})
assert.equal(authenticatedPreview.status, 200)
assert.equal((await authenticatedPreview.text()).includes('ТЕСТ ПРЕДПРОСМОТРА'), true)
mkdirSync('output/playwright', { recursive: true })
if (process.env.CMS_PREVIEW_SMOKE_SKIP_BROWSER === '1') {
  console.log(`Preview HTTP smoke passed: ${previewId}; public homepage unchanged.`)
  process.exit(0)
}
for (const [name, viewport] of [['desktop', '1440,900'], ['mobile', '390,844']]) {
  const run = spawnSync(process.execPath, [
    'node_modules/playwright/cli.js', 'screenshot', '--browser', 'chromium',
    '--viewport-size', viewport, '--wait-for-selector', 'text=ТЕСТ ПРЕДПРОСМОТРА',
    '--wait-for-timeout', '2500',
    '--save-har', `output/playwright/cms-preview-${name}.har`,
    previewUrl, `output/playwright/cms-preview-${name}.png`,
  ], { encoding: 'utf8', timeout: 60_000 })
  if (run.status !== 0) throw new Error(`${name} screenshot failed: ${run.stderr || run.stdout}`)
  const har = JSON.parse(readFileSync(`output/playwright/cms-preview-${name}.har`, 'utf8'))
  const urls = har.log.entries.map((entry) => entry.request.url)
  assert.equal(urls.some((url) => /mc\.yandex\.ru|googletagmanager\.com/.test(url)), false)
}
console.log(`Local preview smoke passed: ${previewId}; public homepage unchanged; screenshots captured.`)
