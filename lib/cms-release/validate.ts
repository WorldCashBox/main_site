import { checksum } from './canonical.ts'
import { ReleaseRejected } from './errors.ts'

const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const HEX_RE = /^[0-9a-f]{64}$/i
const CHECKSUM_RE = /^sha256:[0-9a-f]{64}$/i
const RFC3339_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
const BENEFIT_KEYS = ['equipment_selection', 'one_stop_solution', 'turnkey_integration'] as const
const MEDIA_REF_KEYS = ['asset_id', 'version_id', 'variant', 'alt'] as const
const ASSET_KEYS = [
  'asset_id',
  'version_id',
  'variant',
  'media_type',
  'width',
  'height',
  'byte_size',
  'sha256',
  'url',
] as const
const PROMOTION_PAYLOAD_KEYS = [
  'id',
  'title',
  'description',
  'date',
  'validUntil',
  'badge',
  'image',
  'productName',
  'order',
  'media',
] as const
const PUBLIC_RASTER_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
const VARIANT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/
const MAX_IMAGE_DIMENSION = 16_384
const MAX_ASSET_BYTES = 20 * 1024 * 1024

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

export type LegacyReleaseEntry = {
  content_type: 'page.home'
  entry_key: 'route:/'
  schema_version: 1
  revision_id: string
  payload_checksum: string
  payload: { hero: Record<string, unknown> }
}

export type MediaRef = {
  asset_id: string
  version_id: string
  variant: string
  alt: string
}

export type AssetDescriptor = {
  asset_id: string
  version_id: string
  variant: string
  media_type: string
  width: number
  height: number
  byte_size: number
  sha256: string
  url: string
}

export type ReleaseEntry =
  | LegacyReleaseEntry
  | {
      content_type: 'page.home'
      entry_key: 'route:/'
      schema_version: 2
      revision_id: string
      payload_checksum: string
      payload: { hero: Record<string, unknown> }
    }
  | {
      content_type: 'promotion'
      entry_key: `promotion:${number}`
      schema_version: 1
      revision_id: string
      payload_checksum: string
      payload: Record<string, unknown>
    }

export type LegacyReleaseEnvelope = {
  release_id: string
  org_id: 'wcb'
  site_key: 'worldcashbox'
  environment: 'production'
  release_number: number
  renderer_contract: 'worldcashbox@1'
  manifest_checksum: string
  entries: [LegacyReleaseEntry]
  assets: []
  created_at: string
}

export type BundleReleaseEnvelope = Omit<
  LegacyReleaseEnvelope,
  'renderer_contract' | 'entries' | 'assets'
> & {
  renderer_contract: 'worldcashbox@2'
  entries: [Extract<ReleaseEntry, { schema_version: 2 }>, ...ReleaseEntry[]]
  assets: AssetDescriptor[]
}

export type ReleaseEnvelope = LegacyReleaseEnvelope | BundleReleaseEnvelope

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

function validateHeroFields(hero: Record<string, unknown>): void {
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

function validatePageHomeV1Payload(
  payload: unknown,
): asserts payload is LegacyReleaseEntry['payload'] {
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
  validateHeroFields(payload.hero)
}

function mediaKey(value: Pick<MediaRef, 'asset_id' | 'version_id' | 'variant'>): string {
  return `${value.asset_id}\0${value.version_id}\0${value.variant}`
}

function validateMediaRef(value: unknown): asserts value is MediaRef {
  if (
    !exactKeys(value, MEDIA_REF_KEYS) ||
    !ID_RE.test(String(value.asset_id)) ||
    !ID_RE.test(String(value.version_id)) ||
    typeof value.variant !== 'string' ||
    !VARIANT_RE.test(value.variant) ||
    !boundedText(value.alt, 240)
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
}

function validatePageHomeV2Payload(payload: unknown): MediaRef[] {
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
    'media',
  ]
  if (!exactKeys(payload.hero, heroFields)) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  validateHeroFields(payload.hero)
  if (!exactKeys(payload.hero.media, ['left', 'right'])) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  validateMediaRef(payload.hero.media.left)
  validateMediaRef(payload.hero.media.right)
  return [payload.hero.media.left, payload.hero.media.right]
}

function validDateTime(value: unknown): boolean {
  return (
    typeof value === 'string' &&
    RFC3339_RE.test(value) &&
    !Number.isNaN(Date.parse(value))
  )
}

function validatePromotionPayload(payload: unknown, stableId: number): MediaRef {
  if (
    !exactKeys(payload, PROMOTION_PAYLOAD_KEYS) ||
    payload.id !== stableId ||
    !Number.isSafeInteger(payload.id) ||
    !boundedText(payload.title, 300) ||
    !boundedText(payload.description, 10_000) ||
    !validDateTime(payload.date) ||
    !validDateTime(payload.validUntil) ||
    !boundedText(payload.badge, 160) ||
    !boundedText(payload.image, 1_024) ||
    typeof payload.productName !== 'string' ||
    payload.productName.length > 300 ||
    !Number.isSafeInteger(payload.order) ||
    (payload.order as number) < 0
  ) {
    throw new ReleaseRejected(422, 'invalid_payload')
  }
  validateMediaRef(payload.media)
  return payload.media
}

function validateAssetDescriptor(value: unknown): AssetDescriptor {
  if (
    !exactKeys(value, ASSET_KEYS) ||
    !ID_RE.test(String(value.asset_id)) ||
    !ID_RE.test(String(value.version_id)) ||
    typeof value.variant !== 'string' ||
    !VARIANT_RE.test(value.variant) ||
    typeof value.media_type !== 'string' ||
    !PUBLIC_RASTER_TYPES.has(value.media_type) ||
    !Number.isInteger(value.width) ||
    (value.width as number) < 1 ||
    (value.width as number) > MAX_IMAGE_DIMENSION ||
    !Number.isInteger(value.height) ||
    (value.height as number) < 1 ||
    (value.height as number) > MAX_IMAGE_DIMENSION ||
    !Number.isInteger(value.byte_size) ||
    (value.byte_size as number) < 1 ||
    (value.byte_size as number) > MAX_ASSET_BYTES ||
    typeof value.sha256 !== 'string' ||
    !HEX_RE.test(value.sha256)
  ) {
    throw new ReleaseRejected(422, 'invalid_asset')
  }
  try {
    const url = new URL(String(value.url))
    if (
      url.protocol !== 'https:' ||
      url.username !== '' ||
      url.password !== '' ||
      url.hostname === ''
    ) {
      throw new Error('not a public HTTPS URL')
    }
  } catch {
    throw new ReleaseRejected(422, 'invalid_asset')
  }
  return value as AssetDescriptor
}

function validateEntryChecksum(entry: Record<string, unknown>): void {
  if (!isChecksum(entry.payload_checksum) || checksum(entry.payload) !== entry.payload_checksum) {
    throw new ReleaseRejected(422, 'checksum_mismatch')
  }
}

function validateLegacyEntries(value: Record<string, unknown>): void {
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
  validatePageHomeV1Payload(entry.payload)
  validateEntryChecksum(entry)
}

function validateBundleEntries(value: Record<string, unknown>): void {
  if (!Array.isArray(value.entries) || value.entries.length < 1 || !Array.isArray(value.assets)) {
    throw new ReleaseRejected(422, 'invalid_snapshot')
  }

  const refs: MediaRef[] = []
  const revisionIds = new Set<string>()
  const promotionKeys = new Set<string>()
  for (let index = 0; index < value.entries.length; index += 1) {
    const entry = value.entries[index]
    if (!exactKeys(entry, ENTRY_KEYS) || !ID_RE.test(String(entry.revision_id))) {
      throw new ReleaseRejected(422, 'invalid_snapshot')
    }
    if (revisionIds.has(entry.revision_id as string)) {
      throw new ReleaseRejected(422, 'invalid_snapshot')
    }
    revisionIds.add(entry.revision_id as string)

    if (index === 0) {
      if (
        entry.content_type !== 'page.home' ||
        entry.entry_key !== 'route:/' ||
        entry.schema_version !== 2
      ) {
        throw new ReleaseRejected(422, 'wrong_audience_or_contract')
      }
      refs.push(...validatePageHomeV2Payload(entry.payload))
    } else {
      if (
        entry.content_type !== 'promotion' ||
        entry.schema_version !== 1 ||
        typeof entry.entry_key !== 'string' ||
        !/^promotion:[1-9]\d*$/.test(entry.entry_key)
      ) {
        throw new ReleaseRejected(422, 'wrong_audience_or_contract')
      }
      if (promotionKeys.has(entry.entry_key)) {
        throw new ReleaseRejected(422, 'invalid_snapshot')
      }
      promotionKeys.add(entry.entry_key)
      const stableId = Number(entry.entry_key.slice('promotion:'.length))
      if (!Number.isSafeInteger(stableId)) {
        throw new ReleaseRejected(422, 'invalid_payload')
      }
      refs.push(validatePromotionPayload(entry.payload, stableId))
    }
    validateEntryChecksum(entry)
  }

  const descriptors = new Map<string, AssetDescriptor>()
  for (const rawAsset of value.assets) {
    const asset = validateAssetDescriptor(rawAsset)
    const key = mediaKey(asset)
    if (descriptors.has(key)) {
      throw new ReleaseRejected(422, 'duplicate_asset')
    }
    descriptors.set(key, asset)
  }
  const referencedKeys = new Set(refs.map(mediaKey))
  if (
    Array.from(referencedKeys).some((key) => !descriptors.has(key)) ||
    Array.from(descriptors.keys()).some((key) => !referencedKeys.has(key))
  ) {
    throw new ReleaseRejected(422, 'unresolved_asset')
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
    (value.renderer_contract !== 'worldcashbox@1' &&
      value.renderer_contract !== 'worldcashbox@2')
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
  if (value.renderer_contract === 'worldcashbox@1') {
    validateLegacyEntries(value)
  } else {
    validateBundleEntries(value)
  }

  const { manifest_checksum: declared, ...withoutManifest } = value
  if (!isChecksum(declared) || checksum(withoutManifest) !== declared) {
    throw new ReleaseRejected(422, 'checksum_mismatch')
  }

  return value as ReleaseEnvelope
}
