/**
 * Hub VPS HTTP smoke for CMS release receiver.
 * Invoked inside docker network against the built Next app. Not a unit test.
 *
 * Env: APP_HOST, SECRET, STORAGE_MOUNT (default /cms-releases)
 */
import { createHash, createHmac, randomUUID } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import http from 'node:http'
import { join } from 'node:path'

const secret = process.env.SECRET
const host = process.env.APP_HOST
const storageMount = process.env.STORAGE_MOUNT || '/cms-releases'

if (!secret || !host) {
  console.error('SECRET and APP_HOST are required')
  process.exit(1)
}

const payloadHero = {
  hero: {
    eyebrow: 'VPS',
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
  },
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

function checksum(value) {
  return `sha256:${createHash('sha256').update(canonical(value), 'utf8').digest('hex')}`
}

function envelope(releaseNumber) {
  const entry = {
    content_type: 'page.home',
    entry_key: 'route:/',
    schema_version: 1,
    revision_id: randomUUID(),
    payload_checksum: checksum(payloadHero),
    payload: payloadHero,
  }
  const base = {
    release_id: randomUUID(),
    org_id: 'wcb',
    site_key: 'worldcashbox',
    environment: 'production',
    release_number: releaseNumber,
    renderer_contract: 'worldcashbox@1',
    entries: [entry],
    assets: [],
    created_at: '2026-09-20T12:00:00Z',
  }
  base.manifest_checksum = checksum(base)
  return base
}

function sign(body) {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
}

function request(method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host,
        port: 3000,
        path,
        method,
        headers: {
          ...headers,
          'Content-Length': body ? Buffer.byteLength(body) : 0,
        },
      },
      (res) => {
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            body: Buffer.concat(chunks).toString('utf8'),
            headers: res.headers,
          })
        })
      },
    )
    req.on('error', reject)
    if (body) req.write(body)
    req.end()
  })
}

const env = envelope(1)
const body = Buffer.from(JSON.stringify(env))
const sig = sign(body)

const first = await request('POST', '/api/cms-release/receive', body, {
  'Content-Type': 'application/json',
  'X-WCB-Release-Signature': sig,
})
if (first.status !== 201) throw new Error(`expected 201 got ${first.status} ${first.body}`)

const replay = await request('POST', '/api/cms-release/receive', body, {
  'Content-Type': 'application/json',
  'X-WCB-Release-Signature': sig,
})
if (replay.status !== 200) throw new Error(`expected 200 replay got ${replay.status} ${replay.body}`)

const pretty = Buffer.from(JSON.stringify(env, null, 2))
const prettySig = sign(pretty)
const changed = await request('POST', '/api/cms-release/receive', pretty, {
  'Content-Type': 'application/json',
  'X-WCB-Release-Signature': prettySig,
})
if (changed.status !== 409) throw new Error(`expected 409 got ${changed.status} ${changed.body}`)

const dep = await request('GET', '/api/cms-release/deployment', null)
if (dep.status !== 200) throw new Error(`expected deployment 200 got ${dep.status}`)
const depJson = JSON.parse(dep.body)
if (depJson.release_id !== env.release_id) throw new Error('deployment id mismatch')
if (dep.headers['cache-control'] !== 'no-store') throw new Error('missing no-store')

const bad = await request('POST', '/api/cms-release/receive', body, {
  'Content-Type': 'application/json',
  'X-WCB-Release-Signature': `sha256=${'0'.repeat(64)}`,
})
if (bad.status !== 401) throw new Error(`expected 401 got ${bad.status}`)

const oversized = Buffer.alloc(64 * 1024 + 1, 0x61)
const overSig = sign(oversized)
const big = await request('POST', '/api/cms-release/receive', oversized, {
  'Content-Type': 'application/json',
  'X-WCB-Release-Signature': overSig,
})
if (big.status !== 413) throw new Error(`expected 413 got ${big.status}`)

const snapPath = join(storageMount, 'releases', `${env.release_id}.json`)
const snap = readFileSync(snapPath)
if (!snap.equals(body)) throw new Error('snapshot bytes mismatch')
const mode = (statSync(snapPath).mode & 0o777).toString(8)
if (mode !== '600') throw new Error(`expected mode 600 got ${mode}`)

console.log('HTTP_SMOKE_OK')
