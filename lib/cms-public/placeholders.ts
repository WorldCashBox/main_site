import type { AssetDescriptor } from '../cms-release/validate.ts'

/** SHA-256 of the Sites Slice 05 import 1×1 PNG placeholder. */
export const PLACEHOLDER_BANNER_SHA256 =
  '6da8aefc584ea4885f5e2f7a669dc9c0479593cb3efc365f65c90c840ad8ade9'

export function isPlaceholderAsset(asset: Pick<AssetDescriptor, 'width' | 'height' | 'sha256'>): boolean {
  return (
    asset.sha256 === PLACEHOLDER_BANNER_SHA256 ||
    (asset.width === 1 && asset.height === 1)
  )
}

export function resolvePublicImageUrl(asset: AssetDescriptor): string {
  if (isPlaceholderAsset(asset)) return ''
  return asset.url
}
