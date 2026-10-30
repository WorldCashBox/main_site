import { isAbsolute, resolve } from 'node:path'
import { isReleaseRef } from '../cms-release/pin.ts'
import { ReleaseConfigError } from '../cms-release/errors.ts'
import { assertSafeStorageRoot } from '../cms-release/storage.ts'

export type CmsCatalogPublicRenderMode = 'legacy' | 'shadow' | 'cms'

const MODE_SET = new Set<CmsCatalogPublicRenderMode>(['legacy', 'shadow', 'cms'])
const RELEASE_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type CmsCatalogPublicConfig = {
  mode: CmsCatalogPublicRenderMode
  releaseId: string | null
  storageRoot: string | null
}

function samePath(a: string, b: string): boolean {
  return resolve(a) === resolve(b)
}

function isNestedPath(parent: string, child: string): boolean {
  const root = resolve(parent)
  const target = resolve(child)
  if (target === root) return true
  const prefix = root.endsWith('\\') || root.endsWith('/') ? root : root + '/'
  const normalized = target.replace(/\\/g, '/')
  const normalizedPrefix = prefix.replace(/\\/g, '/')
  return normalized.startsWith(normalizedPrefix)
}

export function parseCmsCatalogPublicRenderMode(
  raw: string | undefined,
): CmsCatalogPublicRenderMode {
  const value = (raw || 'legacy').trim().toLowerCase()
  if (!MODE_SET.has(value as CmsCatalogPublicRenderMode)) {
    throw new ReleaseConfigError('release_unavailable')
  }
  return value as CmsCatalogPublicRenderMode
}

export function requireCmsCatalogPublicConfig(
  env: NodeJS.ProcessEnv = process.env,
  checkoutRoot = process.cwd(),
): CmsCatalogPublicConfig {
  const mode = parseCmsCatalogPublicRenderMode(env.CMS_CATALOG_PUBLIC_RENDER_MODE)
  if (mode === 'legacy') {
    return { mode, releaseId: null, storageRoot: null }
  }

  const releaseId = (env.CMS_CATALOG_PUBLIC_RELEASE_ID || '').trim()
  if (!isReleaseRef(releaseId, RELEASE_ID_RE)) {
    throw new ReleaseConfigError('release_unavailable')
  }

  const storageRoot = (env.CMS_CATALOG_RELEASE_STORAGE_ROOT || '').trim()
  if (!storageRoot || !isAbsolute(storageRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }

  const resolved = assertSafeStorageRoot(resolve(storageRoot), checkoutRoot)
  const contentStorageRoot = (env.CMS_RELEASE_STORAGE_ROOT || '').trim()
  if (contentStorageRoot) {
    if (!isAbsolute(contentStorageRoot)) {
      throw new ReleaseConfigError('release_unavailable')
    }
    if (
      samePath(resolved, contentStorageRoot) ||
      isNestedPath(contentStorageRoot, resolved) ||
      isNestedPath(resolved, contentStorageRoot)
    ) {
      throw new ReleaseConfigError('release_unavailable')
    }
  }

  return {
    mode,
    releaseId,
    storageRoot: resolved,
  }
}

export function isCmsCatalogWriteRetired(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  try {
    return parseCmsCatalogPublicRenderMode(env.CMS_CATALOG_PUBLIC_RENDER_MODE) === 'cms'
  } catch {
    return false
  }
}
