import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { link, mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { ReleaseRejected } from './cms-release/errors.ts'
import {
  type BlogArticlePayload,
  validateArticlePayload,
} from './cms-blog-release/validate.ts'

const MAX_BYTES = 256 * 1024
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const HEX_RE = /^[0-9a-f]{64}$/i
const BUILD_RE = /^[0-9a-f]{40}$/i
const BLOG_ROUTE_RE = /^\/blog\/([a-z0-9]+(?:-[a-z0-9]+)*)$/
const BENEFIT_KEYS = ['equipment_selection', 'one_stop_solution', 'turnkey_integration']
const HERO_TEXT_FIELDS = [
  'eyebrow', 'title_line_1', 'title_line_2', 'lead', 'supporting_line',
  'primary_cta_label', 'secondary_cta_label', 'benefits',
] as const

export type PreviewHeroMedia = { src: string; alt: string }

type PreviewSnapshotBase = {
  preview_id: string
  org_id: 'wcb'
  site_key: 'worldcashbox'
  environment: 'preview'
  revision_id: string
  baseline: { renderer_build: string; non_editorial_slots: 'site-local-live' }
  baseline_checksum: string
  payload_checksum: string
  snapshot_checksum: string
  expires_at: string
}

export type HomePreviewSnapshot = PreviewSnapshotBase & {
  renderer_contract: 'worldcashbox@1' | 'worldcashbox@2'
  route: '/'
  payload: { hero: Record<string, unknown> }
}

export type BlogPreviewSnapshot = PreviewSnapshotBase & {
  renderer_contract: 'worldcashbox-blog@1'
  route: `/blog/${string}`
  payload: { article: BlogArticlePayload }
}

export type PreviewSnapshot = HomePreviewSnapshot | BlogPreviewSnapshot

export class PreviewRejected extends Error {
  status: number
  code: string
  constructor(status: number, code: string) {
    super(code)
    this.status = status
    this.code = code
  }
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const object = value as Record<string, unknown>
    return `{${Object.keys(object).sort().map(key => `${JSON.stringify(key)}:${canonical(object[key])}`).join(',')}}`
  }
  return JSON.stringify(value)
}

export function checksum(value: unknown): string {
  return `sha256:${createHash('sha256').update(canonical(value), 'utf8').digest('hex')}`
}

function exactKeys(value: unknown, keys: string[]): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).sort().join(',') === [...keys].sort().join(',')
}

function boundedText(value: unknown, max: number): boolean {
  return typeof value === 'string' && value.length > 0 && value.length <= max
}

function absoluteHttpUrl(value: unknown): boolean {
  if (typeof value !== 'string' || value.length > 2048) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function validateHeroText(hero: Record<string, unknown>): void {
  const limits: Record<string, number> = {
    eyebrow: 120, title_line_1: 120, title_line_2: 120, lead: 280,
    supporting_line: 280, primary_cta_label: 80, secondary_cta_label: 80,
  }
  if (Object.entries(limits).some(([key, max]) => !boundedText(hero[key], max)) ||
      !Array.isArray(hero.benefits) || hero.benefits.length !== 3 ||
      hero.benefits.some((benefit: unknown, index: number) =>
        !exactKeys(benefit, ['key', 'text']) || benefit.key !== BENEFIT_KEYS[index] ||
        !boundedText(benefit.text, 160))) {
    throw new PreviewRejected(422, 'invalid_payload')
  }
}

function validateHeroMedia(media: unknown): void {
  if (!exactKeys(media, ['left', 'right'])) throw new PreviewRejected(422, 'invalid_payload')
  for (const side of ['left', 'right'] as const) {
    const item = media[side]
    if (!exactKeys(item, ['src', 'alt']) ||
        !absoluteHttpUrl(item.src) ||
        !boundedText(item.alt, 240)) {
      throw new PreviewRejected(422, 'invalid_payload')
    }
  }
}

function validateHomePayload(
  contract: 'worldcashbox@1' | 'worldcashbox@2',
  payload: unknown,
): asserts payload is HomePreviewSnapshot['payload'] {
  if (!exactKeys(payload, ['hero'])) throw new PreviewRejected(422, 'invalid_payload')
  const hero = payload.hero
  if (contract === 'worldcashbox@1') {
    if (!exactKeys(hero, [...HERO_TEXT_FIELDS])) throw new PreviewRejected(422, 'invalid_payload')
    validateHeroText(hero)
    return
  }
  if (!exactKeys(hero, [...HERO_TEXT_FIELDS, 'media'])) {
    throw new PreviewRejected(422, 'invalid_payload')
  }
  validateHeroText(hero)
  validateHeroMedia(hero.media)
}

function validateBlogPayload(
  route: string,
  payload: unknown,
): asserts payload is BlogPreviewSnapshot['payload'] {
  const match = BLOG_ROUTE_RE.exec(route)
  if (!match) throw new PreviewRejected(422, 'wrong_audience_or_contract')
  if (!exactKeys(payload, ['article'])) throw new PreviewRejected(422, 'invalid_payload')
  try {
    validateArticlePayload(payload.article, match[1])
  } catch (error) {
    if (error instanceof ReleaseRejected) {
      throw new PreviewRejected(422, 'invalid_payload')
    }
    throw error
  }
}

export function validateSnapshot(
  value: unknown, rendererBuild: string, now = Date.now(),
): PreviewSnapshot {
  const fields = ['preview_id', 'org_id', 'site_key', 'environment', 'renderer_contract',
    'route', 'revision_id', 'baseline', 'baseline_checksum', 'payload',
    'payload_checksum', 'snapshot_checksum', 'expires_at']
  if (!exactKeys(value, fields)) throw new PreviewRejected(422, 'invalid_snapshot')
  const contract = value.renderer_contract
  if (!ID_RE.test(String(value.preview_id)) || !ID_RE.test(String(value.revision_id)) ||
      value.org_id !== 'wcb' || value.site_key !== 'worldcashbox' ||
      value.environment !== 'preview') {
    throw new PreviewRejected(422, 'wrong_audience_or_contract')
  }
  if (!BUILD_RE.test(rendererBuild) ||
      !exactKeys(value.baseline, ['renderer_build', 'non_editorial_slots']) ||
      value.baseline.renderer_build !== rendererBuild ||
      value.baseline.non_editorial_slots !== 'site-local-live' ||
      value.baseline_checksum !== checksum(value.baseline)) {
    throw new PreviewRejected(422, 'baseline_mismatch')
  }

  const expires = typeof value.expires_at === 'string' ? Date.parse(value.expires_at) : NaN
  if (!Number.isFinite(expires) || expires <= now || expires > now + 10 * 60_000 + 5_000) {
    throw new PreviewRejected(422, 'invalid_expiry')
  }

  if (contract === 'worldcashbox@1' || contract === 'worldcashbox@2') {
    if (value.route !== '/') throw new PreviewRejected(422, 'wrong_audience_or_contract')
    validateHomePayload(contract, value.payload)
  } else if (contract === 'worldcashbox-blog@1') {
    if (typeof value.route !== 'string' || !BLOG_ROUTE_RE.test(value.route)) {
      throw new PreviewRejected(422, 'wrong_audience_or_contract')
    }
    validateBlogPayload(value.route, value.payload)
  } else {
    throw new PreviewRejected(422, 'wrong_audience_or_contract')
  }

  if (typeof value.payload_checksum !== 'string' ||
      !value.payload_checksum.startsWith('sha256:') ||
      !HEX_RE.test(value.payload_checksum.slice(7)) ||
      checksum(value.payload) !== value.payload_checksum) {
    throw new PreviewRejected(422, 'checksum_mismatch')
  }
  const { snapshot_checksum: _snapshotChecksum, ...unsigned } = value
  if (value.snapshot_checksum !== checksum(unsigned)) {
    throw new PreviewRejected(422, 'checksum_mismatch')
  }
  return value as PreviewSnapshot
}

export function verifySignature(body: Buffer, signature: string | null, secret: string): void {
  if (secret.length < 32 || !signature?.startsWith('sha256=')) {
    throw new PreviewRejected(401, 'invalid_signature')
  }
  const hex = signature.slice(7)
  if (!HEX_RE.test(hex)) throw new PreviewRejected(401, 'invalid_signature')
  const actual = Buffer.from(hex, 'hex')
  const expected = createHmac('sha256', secret).update(body).digest()
  if (!timingSafeEqual(actual, expected)) throw new PreviewRejected(401, 'invalid_signature')
}

export async function receivePreview(
  body: Buffer, signature: string | null, secret: string, storeDir: string,
  rendererBuild: string, now = Date.now(),
): Promise<{ preview_id: string; payload_checksum: string; replay: boolean }> {
  if (body.byteLength > MAX_BYTES) throw new PreviewRejected(413, 'snapshot_too_large')
  verifySignature(body, signature, secret)
  let parsed: unknown
  try { parsed = JSON.parse(body.toString('utf8')) } catch {
    throw new PreviewRejected(422, 'invalid_json')
  }
  const snapshot = validateSnapshot(parsed, rendererBuild, now)
  if (!isAbsolute(storeDir)) throw new Error('CMS_PREVIEW_STORE_DIR must be absolute')
  await mkdir(storeDir, { recursive: true, mode: 0o700 })
  const target = join(storeDir, `${snapshot.preview_id}.json`)
  const temp = join(storeDir, `.${snapshot.preview_id}.${process.pid}.${randomUUID()}.tmp`)
  const serialized = JSON.stringify(snapshot)
  await writeFile(temp, serialized, { flag: 'wx', mode: 0o600 })
  try {
    try {
      await link(temp, target)
      return { preview_id: snapshot.preview_id, payload_checksum: snapshot.payload_checksum, replay: false }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      const prior = JSON.parse(await readFile(target, 'utf8')) as unknown
      if (canonical(prior) !== canonical(snapshot)) throw new PreviewRejected(409, 'preview_replay_conflict')
      return { preview_id: snapshot.preview_id, payload_checksum: snapshot.payload_checksum, replay: true }
    }
  } finally {
    await unlink(temp)
  }
}

export async function readPreview(
  previewId: string, storeDir: string, rendererBuild: string, now = Date.now(),
): Promise<PreviewSnapshot> {
  if (!ID_RE.test(previewId) || !isAbsolute(storeDir)) {
    throw new PreviewRejected(404, 'preview_not_found')
  }
  let value: unknown
  try {
    value = JSON.parse(await readFile(join(storeDir, `${previewId}.json`), 'utf8'))
  } catch {
    throw new PreviewRejected(404, 'preview_not_found')
  }
  const snapshot = validateSnapshot(value, rendererBuild, now)
  if (snapshot.preview_id !== previewId) throw new PreviewRejected(404, 'preview_not_found')
  return snapshot
}
