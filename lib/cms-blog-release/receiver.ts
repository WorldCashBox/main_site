import { isAbsolute, resolve } from 'node:path'
import { ReleaseConfigError, ReleaseRejected } from '../cms-release/errors.ts'
import { verifyReleaseSignature } from '../cms-release/hmac.ts'
import {
  assertSafeStorageRoot,
  prepareStorageRoot,
  readActivePointer,
  readStoredRelease,
  storeReleaseSnapshot,
  type StoreOptions,
} from '../cms-release/storage.ts'
import { validateBlogReleaseEnvelope } from './validate.ts'

export const CMS_BLOG_RELEASE_MAX_BYTES = 10 * 1024 * 1024

export type BlogDeploymentStatus = {
  release_id: string | null
  manifest_checksum: string | null
  observed_at: string | null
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

export function requireBlogReleaseConfig(
  secret: string,
  storageRoot: string,
  checkoutRoot?: string,
  contentSecret: string = process.env.CMS_RELEASE_DELIVERY_SECRET || '',
  catalogSecret: string = process.env.CMS_CATALOG_RELEASE_DELIVERY_SECRET || '',
  previewSecret: string = process.env.CMS_PREVIEW_DELIVERY_SECRET || '',
  contentStorageRoot: string = process.env.CMS_RELEASE_STORAGE_ROOT || '',
  catalogStorageRoot: string = process.env.CMS_CATALOG_RELEASE_STORAGE_ROOT || '',
): void {
  if (secret.length < 32 || !storageRoot || !isAbsolute(storageRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }
  if (
    (contentSecret && contentSecret === secret) ||
    (catalogSecret && catalogSecret === secret) ||
    (previewSecret && previewSecret === secret)
  ) {
    throw new ReleaseConfigError('release_unavailable')
  }
  const resolved = assertSafeStorageRoot(storageRoot, checkoutRoot)
  assertDistinctRoot(resolved, contentStorageRoot)
  assertDistinctRoot(resolved, catalogStorageRoot)
}

export async function receiveBlogRelease(input: {
  body: Buffer
  signature: string | null
  secret: string
  storageRoot: string
  checkoutRoot?: string
  contentSecret?: string
  catalogSecret?: string
  previewSecret?: string
  contentStorageRoot?: string
  catalogStorageRoot?: string
  now?: Date
  lockTimeoutMs?: number
  lockRetryMs?: number
}): Promise<{
  release_id: string
  manifest_checksum: string
  applied_at: string
  replay: boolean
}> {
  if (input.body.byteLength > CMS_BLOG_RELEASE_MAX_BYTES) {
    throw new ReleaseRejected(413, 'snapshot_too_large')
  }
  requireBlogReleaseConfig(
    input.secret,
    input.storageRoot,
    input.checkoutRoot,
    input.contentSecret,
    input.catalogSecret,
    input.previewSecret,
    input.contentStorageRoot,
    input.catalogStorageRoot,
  )
  verifyReleaseSignature(input.body, input.signature, input.secret)

  let parsed: unknown
  try {
    parsed = JSON.parse(input.body.toString('utf8'))
  } catch {
    throw new ReleaseRejected(422, 'invalid_json')
  }

  const envelope = validateBlogReleaseEnvelope(parsed)
  const root = await prepareStorageRoot(input.storageRoot, input.checkoutRoot)
  const nowIso = (input.now ?? new Date()).toISOString().replace(/\.\d{3}Z$/, 'Z')
  const options: StoreOptions = {
    lockTimeoutMs: input.lockTimeoutMs,
    lockRetryMs: input.lockRetryMs,
  }
  return storeReleaseSnapshot(
    root,
    envelope,
    input.body,
    nowIso,
    options,
    validateBlogReleaseEnvelope,
  )
}

export async function getBlogDeploymentStatus(input: {
  storageRoot: string
  checkoutRoot?: string
}): Promise<BlogDeploymentStatus> {
  assertSafeStorageRoot(input.storageRoot, input.checkoutRoot)
  const root = await prepareStorageRoot(input.storageRoot, input.checkoutRoot)
  const active = await readActivePointer(root)
  if (active === null) {
    return { release_id: null, manifest_checksum: null, observed_at: null }
  }
  const stored = await readStoredRelease(
    root,
    active.release_id,
    validateBlogReleaseEnvelope,
  )
  if (
    stored.release_id !== active.release_id ||
    stored.manifest_checksum !== active.manifest_checksum ||
    stored.renderer_contract !== 'worldcashbox-blog@1'
  ) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
  return {
    release_id: active.release_id,
    manifest_checksum: active.manifest_checksum,
    observed_at: active.applied_at,
  }
}

export { ReleaseRejected, ReleaseConfigError } from '../cms-release/errors.ts'
export { checksum, canonicalJson } from '../cms-release/canonical.ts'
export { validateBlogReleaseEnvelope } from './validate.ts'
