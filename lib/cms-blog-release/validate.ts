import { checksum } from '../cms-release/canonical.ts'
import { ReleaseRejected } from '../cms-release/errors.ts'

const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const HEX_RE = /^[0-9a-f]{64}$/i
const CHECKSUM_RE = /^sha256:[0-9a-f]{64}$/i
const RFC3339_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAX_ARTICLES = 5_000

const ENVELOPE_KEYS = [
  'release_id',
  'org_id',
  'site_key',
  'environment',
  'release_number',
  'renderer_contract',
  'manifest_checksum',
  'entries',
  'assets',
  'created_at',
] as const

const ENTRY_KEYS = [
  'content_type',
  'entry_key',
  'schema_version',
  'revision_id',
  'payload_checksum',
  'payload',
] as const

const ARTICLE_KEYS = [
  'slug',
  'title',
  'description',
  'publishedAt',
  'updatedAt',
  'keywords',
  'coverImage',
  'coverImageFocusX',
  'coverImageFocusY',
  'sections',
  'faq',
] as const

export type BlogArticlePayload = {
  slug: string
  title: string
  description: string
  publishedAt: string
  updatedAt: string
  keywords: string[]
  coverImage?: string
  coverImageFocusX?: number
  coverImageFocusY?: number
  sections: Array<Record<string, unknown>>
  faq?: Array<{ question: string; answer: string }>
}

export type BlogReleaseEntry = {
  content_type: 'article'
  entry_key: `article:${string}`
  schema_version: 1
  revision_id: string
  payload_checksum: string
  payload: BlogArticlePayload
}

export type BlogReleaseEnvelope = {
  release_id: string
  org_id: 'wcb'
  site_key: 'worldcashbox'
  environment: 'production'
  release_number: number
  renderer_contract: 'worldcashbox-blog@1'
  manifest_checksum: string
  entries: BlogReleaseEntry[]
  assets: []
  created_at: string
}

function exactKeys(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).sort().join(',') === [...keys].sort().join(',')
  )
}

function onlyAllowedKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const allowed = new Set(keys)
  return Object.keys(value).every((key) => allowed.has(key))
}

function boundedText(value: unknown, max: number): boolean {
  return typeof value === 'string' && value.length > 0 && value.length <= max
}

function validDate(value: unknown): boolean {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function isChecksum(value: unknown): value is string {
  return typeof value === 'string' && CHECKSUM_RE.test(value) && HEX_RE.test(value.slice(7))
}

function validPublicPath(value: unknown): boolean {
  return boundedText(value, 1_024) && ((value as string).startsWith('/') || (value as string).startsWith('https://'))
}

function validateSection(value: unknown): void {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  const section = value as Record<string, unknown>
  if (
    (section.type === 'p' &&
      (!exactKeys(section, ['type', 'content']) || !boundedText(section.content, 50_000))) ||
    ((section.type === 'h2' || section.type === 'h3') &&
      (!exactKeys(section, ['type', 'content']) || !boundedText(section.content, 500)))
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (section.type === 'ul') {
    if (
      !exactKeys(section, ['type', 'content']) ||
      !Array.isArray(section.content) ||
      section.content.length < 1 ||
      section.content.length > 100 ||
      section.content.some((item) => !boundedText(item, 2_000))
    ) {
      throw new ReleaseRejected(422, 'invalid_payload')
    }
    return
  }
  if (section.type === 'image') {
    if (
      !onlyAllowedKeys(section, ['type', 'src', 'alt', 'caption']) ||
      !validPublicPath(section.src) ||
      !boundedText(section.alt, 500) ||
      (section.caption !== undefined && !boundedText(section.caption, 1_000))
    ) {
      throw new ReleaseRejected(422, 'invalid_payload')
    }
    return
  }
  if (section.type !== 'p' && section.type !== 'h2' && section.type !== 'h3') {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
}

export function validateArticlePayload(payload: unknown, expectedSlug: string): void {
  if (
    payload === null ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    !onlyAllowedKeys(payload as Record<string, unknown>, ARTICLE_KEYS)
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  const article = payload as Record<string, unknown>
  if (
    article.slug !== expectedSlug ||
    !SLUG_RE.test(expectedSlug) ||
    expectedSlug.length > 200 ||
    !boundedText(article.title, 300) ||
    !boundedText(article.description, 2_000) ||
    !validDate(article.publishedAt) ||
    !validDate(article.updatedAt) ||
    !Array.isArray(article.keywords) ||
    article.keywords.length < 1 ||
    article.keywords.length > 64 ||
    article.keywords.some((keyword) => !boundedText(keyword, 120)) ||
    !Array.isArray(article.sections) ||
    article.sections.length < 1 ||
    article.sections.length > 200
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (article.coverImage !== undefined && !validPublicPath(article.coverImage)) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  for (const key of ['coverImageFocusX', 'coverImageFocusY']) {
    const value = article[key]
    if (
      value !== undefined &&
      (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100)
    ) {
      throw new ReleaseRejected(422, 'invalid_payload')
    }
  }
  for (const section of article.sections) validateSection(section)
  if (article.faq !== undefined) {
    if (!Array.isArray(article.faq) || article.faq.length > 50) {
      throw new ReleaseRejected(422, 'invalid_payload')
    }
    for (const item of article.faq) {
      if (
        !exactKeys(item, ['question', 'answer']) ||
        !boundedText(item.question, 500) ||
        !boundedText(item.answer, 10_000)
      ) {
        throw new ReleaseRejected(422, 'invalid_payload')
      }
    }
  }
}

function validateEntries(value: Record<string, unknown>): void {
  if (
    !Array.isArray(value.entries) ||
    value.entries.length > MAX_ARTICLES ||
    !Array.isArray(value.assets) ||
    value.assets.length !== 0
  ) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  const revisionIds = new Set<string>()
  const articleKeys = new Set<string>()
  for (const rawEntry of value.entries) {
    if (!exactKeys(rawEntry, ENTRY_KEYS) || !ID_RE.test(String(rawEntry.revision_id))) {
      throw new ReleaseRejected(422, 'invalid_snapshot')
    }
    if (
      rawEntry.content_type !== 'article' ||
      rawEntry.schema_version !== 1 ||
      typeof rawEntry.entry_key !== 'string' ||
      !/^article:[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawEntry.entry_key)
    ) {
      throw new ReleaseRejected(422, 'wrong_audience_or_contract')
    }
    if (
      revisionIds.has(rawEntry.revision_id as string) ||
      articleKeys.has(rawEntry.entry_key)
    ) {
      throw new ReleaseRejected(422, 'invalid_snapshot')
    }
    revisionIds.add(rawEntry.revision_id as string)
    articleKeys.add(rawEntry.entry_key)
    validateArticlePayload(rawEntry.payload, rawEntry.entry_key.slice('article:'.length))
    if (
      !isChecksum(rawEntry.payload_checksum) ||
      checksum(rawEntry.payload) !== rawEntry.payload_checksum
    ) {
      throw new ReleaseRejected(422, 'checksum_mismatch')
    }
  }
}

export function validateBlogReleaseEnvelope(value: unknown): BlogReleaseEnvelope {
  if (!exactKeys(value, ENVELOPE_KEYS)) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (
    !ID_RE.test(String(value.release_id)) ||
    value.org_id !== 'wcb' ||
    value.site_key !== 'worldcashbox' ||
    value.environment !== 'production' ||
    value.renderer_contract !== 'worldcashbox-blog@1'
  ) {
    throw new ReleaseRejected(422, 'wrong_audience_or_contract')
  }
  if (
    !Number.isInteger(value.release_number) ||
    (value.release_number as number) < 1 ||
    typeof value.created_at !== 'string' ||
    !RFC3339_RE.test(value.created_at) ||
    Number.isNaN(Date.parse(value.created_at))
  ) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  validateEntries(value)
  const { manifest_checksum: declared, ...withoutManifest } = value
  if (!isChecksum(declared) || checksum(withoutManifest) !== declared) {
    throw new ReleaseRejected(422, 'checksum_mismatch')
  }
  return value as unknown as BlogReleaseEnvelope
}
