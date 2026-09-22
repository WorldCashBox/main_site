import type { HeroCopy } from '../cms-hero.ts'
import type {
  AssetDescriptor,
  BundleReleaseEnvelope,
  MediaRef,
  ReleaseEnvelope,
} from '../cms-release/validate.ts'
import { ReleaseRejected } from '../cms-release/errors.ts'
import type { CmsPublicModel, PublicPromotion } from './model.ts'
import { resolvePublicImageUrl } from './placeholders.ts'

function mediaKey(ref: Pick<MediaRef, 'asset_id' | 'version_id' | 'variant'>): string {
  return `${ref.asset_id}\0${ref.version_id}\0${ref.variant}`
}

function assetIndex(assets: AssetDescriptor[]): Map<string, AssetDescriptor> {
  const map = new Map<string, AssetDescriptor>()
  for (const asset of assets) {
    map.set(mediaKey(asset), asset)
  }
  return map
}

function requireAsset(
  index: Map<string, AssetDescriptor>,
  ref: MediaRef,
): AssetDescriptor {
  const asset = index.get(mediaKey(ref))
  if (!asset) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
  return asset
}

function mapHero(
  payload: Record<string, unknown>,
  index: Map<string, AssetDescriptor>,
): CmsPublicModel['hero'] {
  const hero = payload.hero as Record<string, unknown>
  const media = hero.media as { left: MediaRef; right: MediaRef }
  const left = requireAsset(index, media.left)
  const right = requireAsset(index, media.right)
  const copy: HeroCopy = {
    eyebrow: String(hero.eyebrow),
    title_line_1: String(hero.title_line_1),
    title_line_2: String(hero.title_line_2),
    lead: String(hero.lead),
    supporting_line: String(hero.supporting_line),
    primary_cta_label: String(hero.primary_cta_label),
    secondary_cta_label: String(hero.secondary_cta_label),
    benefits: hero.benefits as HeroCopy['benefits'],
  }
  return {
    ...copy,
    media: {
      left: { src: left.url, alt: media.left.alt },
      right: { src: right.url, alt: media.right.alt },
    },
  }
}

function mapPromotion(
  payload: Record<string, unknown>,
  index: Map<string, AssetDescriptor>,
): PublicPromotion {
  const media = payload.media as MediaRef
  const asset = requireAsset(index, media)
  return {
    id: payload.id as number,
    title: String(payload.title),
    description: String(payload.description),
    date: String(payload.date),
    validUntil: String(payload.validUntil),
    badge: String(payload.badge),
    image: resolvePublicImageUrl(asset),
    productName: String(payload.productName ?? ''),
    order: payload.order as number,
  }
}

export function mapReleaseToPublicModel(envelope: ReleaseEnvelope): CmsPublicModel {
  if (envelope.renderer_contract !== 'worldcashbox@2') {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
  const bundle = envelope as BundleReleaseEnvelope
  const index = assetIndex(bundle.assets)
  const [home, ...rest] = bundle.entries
  if (
    !home ||
    home.content_type !== 'page.home' ||
    home.schema_version !== 2 ||
    home.entry_key !== 'route:/'
  ) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }

  const promotions = rest
    .filter((entry) => entry.content_type === 'promotion')
    .map((entry) => mapPromotion(entry.payload as Record<string, unknown>, index))
    .sort((a, b) => a.order - b.order || a.id - b.id)

  return {
    release_id: bundle.release_id,
    manifest_checksum: bundle.manifest_checksum,
    release_number: bundle.release_number,
    hero: mapHero(home.payload as Record<string, unknown>, index),
    promotions,
  }
}
