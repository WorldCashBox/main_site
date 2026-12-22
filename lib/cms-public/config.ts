import { isAbsolute, resolve } from 'node:path'
import { FOLLOW_ACTIVE_RELEASE, isReleaseRef } from '../cms-release/pin.ts'
import { ReleaseConfigError } from '../cms-release/errors.ts'
import { assertSafeStorageRoot } from '../cms-release/storage.ts'

export type CmsPublicRenderMode = 'legacy' | 'shadow' | 'cms'

const MODE_SET = new Set<CmsPublicRenderMode>(['legacy', 'shadow', 'cms'])
const RELEASE_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type CmsPublicConfig = {
  mode: CmsPublicRenderMode
  releaseId: string | null
  storageRoot: string | null
}

export function parseCmsPublicRenderMode(raw: string | undefined): CmsPublicRenderMode {
  const value = (raw || 'legacy').trim().toLowerCase()
  if (!MODE_SET.has(value as CmsPublicRenderMode)) {
    throw new ReleaseConfigError('release_unavailable')
  }
  return value as CmsPublicRenderMode
}

export function requireCmsPublicConfig(
  env: NodeJS.ProcessEnv = process.env,
  checkoutRoot = process.cwd(),
): CmsPublicConfig {
  const mode = parseCmsPublicRenderMode(env.CMS_PUBLIC_RENDER_MODE)
  if (mode === 'legacy') {
    return { mode, releaseId: null, storageRoot: null }
  }

  const releaseId = (env.CMS_PUBLIC_RELEASE_ID || '').trim() || FOLLOW_ACTIVE_RELEASE
  if (!isReleaseRef(releaseId, RELEASE_ID_RE)) {
    throw new ReleaseConfigError('release_unavailable')
  }

  const storageRoot = (env.CMS_RELEASE_STORAGE_ROOT || '').trim()
  if (!storageRoot || !isAbsolute(storageRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }

  return {
    mode,
    releaseId,
    storageRoot: assertSafeStorageRoot(resolve(storageRoot), checkoutRoot),
  }
}

export function isCmsPublicWriteRetired(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  try {
    return parseCmsPublicRenderMode(env.CMS_PUBLIC_RENDER_MODE) === 'cms'
  } catch {
    return false
  }
}
