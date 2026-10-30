import { isAbsolute, resolve } from 'node:path'
import { isReleaseRef } from '../cms-release/pin.ts'
import { ReleaseConfigError } from '../cms-release/errors.ts'
import { assertSafeStorageRoot } from '../cms-release/storage.ts'

export type CmsBlogPublicRenderMode = 'legacy' | 'shadow' | 'cms'

const MODE_SET = new Set<CmsBlogPublicRenderMode>(['legacy', 'shadow', 'cms'])
const RELEASE_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type CmsBlogPublicConfig = {
  mode: CmsBlogPublicRenderMode
  releaseId: string | null
  storageRoot: string | null
}

function isNestedPath(parent: string, child: string): boolean {
  const root = resolve(parent)
  const target = resolve(child)
  if (target === root) return true
  const prefix = root.endsWith('\\') || root.endsWith('/') ? root : root + '/'
  return target.replace(/\\/g, '/').startsWith(prefix.replace(/\\/g, '/'))
}

function assertDistinctRoot(storageRoot: string, otherRoot: string): void {
  if (!otherRoot) return
  if (
    !isAbsolute(otherRoot) ||
    isNestedPath(storageRoot, otherRoot) ||
    isNestedPath(otherRoot, storageRoot)
  ) {
    throw new ReleaseConfigError('release_unavailable')
  }
}

export function parseCmsBlogPublicRenderMode(
  raw: string | undefined,
): CmsBlogPublicRenderMode {
  const value = (raw || 'legacy').trim().toLowerCase()
  if (!MODE_SET.has(value as CmsBlogPublicRenderMode)) {
    throw new ReleaseConfigError('release_unavailable')
  }
  return value as CmsBlogPublicRenderMode
}

export function requireCmsBlogPublicConfig(
  env: NodeJS.ProcessEnv = process.env,
  checkoutRoot = process.cwd(),
): CmsBlogPublicConfig {
  const mode = parseCmsBlogPublicRenderMode(env.CMS_BLOG_PUBLIC_RENDER_MODE)
  if (mode === 'legacy') {
    return { mode, releaseId: null, storageRoot: null }
  }

  const releaseId = (env.CMS_BLOG_PUBLIC_RELEASE_ID || '').trim()
  if (!isReleaseRef(releaseId, RELEASE_ID_RE)) {
    throw new ReleaseConfigError('release_unavailable')
  }

  const storageRoot = (env.CMS_BLOG_RELEASE_STORAGE_ROOT || '').trim()
  if (!storageRoot || !isAbsolute(storageRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }

  const resolved = assertSafeStorageRoot(resolve(storageRoot), checkoutRoot)
  assertDistinctRoot(resolved, (env.CMS_RELEASE_STORAGE_ROOT || '').trim())
  assertDistinctRoot(resolved, (env.CMS_CATALOG_RELEASE_STORAGE_ROOT || '').trim())

  return { mode, releaseId, storageRoot: resolved }
}

export function isCmsBlogWriteRetired(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  try {
    return parseCmsBlogPublicRenderMode(env.CMS_BLOG_PUBLIC_RENDER_MODE) === 'cms'
  } catch {
    return false
  }
}
