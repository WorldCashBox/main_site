import { checksum } from './canonical.ts'
import { ReleaseRejected } from './errors.ts'

const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const HEX_RE = /^[0-9a-f]{64}$/i
const CHECKSUM_RE = /^sha256:[0-9a-f]{64}$/i
const RFC3339_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
const BENEFIT_KEYS = ['equipment_selection', 'one_stop_solution', 'turnkey_integration'] as const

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

export type ReleaseEntry = {
  content_type: 'page.home'
  entry_key: 'route:/'
  schema_version: 1
  revision_id: string
  payload_checksum: string
  payload: { hero: Record<string, unknown> }
}

export type ReleaseEnvelope = {
  release_id: string
  org_id: 'wcb'
  site_key: 'worldcashbox'
  environment: 'production'
  release_number: number
  renderer_contract: 'worldcashbox@1'
  manifest_checksum: string
  entries: [ReleaseEntry]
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

function boundedText(value: unknown, max: number): boolean {
  return typeof value === 'string' && value.length > 0 && value.length <= max
}

function isChecksum(value: unknown): value is string {
  return typeof value === 'string' && CHECKSUM_RE.test(value) && HEX_RE.test(value.slice(7))
}

function validatePageHomePayload(payload: unknown): asserts payload is ReleaseEntry['payload'] {
  if (!exactKeys(payload, ['hero'])) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  const heroFields = [
    'eyebrow',
    'title_line_1',
    'title_line_2',
    'lead',
    'supporting_line',
    'primary_cta_label',
    'secondary_cta_label',
    'benefits',
  ]
  if (!exactKeys(payload.hero, heroFields)) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  const hero = payload.hero
  const limits: Record<string, number> = {
    eyebrow: 120,
    title_line_1: 120,
    title_line_2: 120,
    lead: 280,
    supporting_line: 280,
    primary_cta_label: 80,
    secondary_cta_label: 80,
  }
  if (Object.entries(limits).some(([key, max]) => !boundedText(hero[key], max))) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  if (
    !Array.isArray(hero.benefits) ||
    hero.benefits.length !== 3 ||
    hero.benefits.some(
      (benefit: unknown, index: number) =>
        !exactKeys(benefit, ['key', 'text']) ||
        benefit.key !== BENEFIT_KEYS[index] ||
        !boundedText(benefit.text, 160),
    )
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
}

export function validateReleaseEnvelope(value: unknown): ReleaseEnvelope {
  if (!exactKeys(value, ENVELOPE_KEYS)) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (
    !ID_RE.test(String(value.release_id)) ||
    value.org_id !== 'wcb' ||
    value.site_key !== 'worldcashbox' ||
    value.environment !== 'production' ||
    value.renderer_contract !== 'worldcashbox@1'
  ) {
    throw new ReleaseRejected(422, 'wrong_audience_or_contract')
  }
  if (
    typeof value.release_number !== 'number' ||
    !Number.isInteger(value.release_number) ||
    value.release_number < 1
  ) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (typeof value.created_at !== 'string' || !RFC3339_RE.test(value.created_at)) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (Date.parse(value.created_at) !== Date.parse(value.created_at)) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (!Array.isArray(value.assets) || value.assets.length !== 0) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (!Array.isArray(value.entries) || value.entries.length !== 1) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }

  const entry = value.entries[0]
  if (!exactKeys(entry, ENTRY_KEYS)) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }
  if (
    entry.content_type !== 'page.home' ||
    entry.entry_key !== 'route:/' ||
    entry.schema_version !== 1 ||
    !ID_RE.test(String(entry.revision_id))
  ) {
    throw new ReleaseRejected(422, 'wrong_audience_or_contract')
  }
  validatePageHomePayload(entry.payload)
  if (!isChecksum(entry.payload_checksum) || checksum(entry.payload) !== entry.payload_checksum) {
    throw new ReleaseRejected(422, 'checksum_mismatch')
  }

  const { manifest_checksum: declared, ...withoutManifest } = value
  if (!isChecksum(declared) || checksum(withoutManifest) !== declared) {
    throw new ReleaseRejected(422, 'checksum_mismatch')
  }

  return value as ReleaseEnvelope
}
