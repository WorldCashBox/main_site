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
import { validateCatalogReleaseEnvelope } from './validate.ts'

export const CMS_CATALOG_RELEASE_MAX_BYTES = 10 * 1024 * 1024

export type CatalogDeploymentStatus = {
  release_id: string | null
  manifest_checksum: string | null
  observed_at: string | null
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

export function requireCatalogReleaseConfig(
  secret: string,
  storageRoot: string,
  checkoutRoot?: string,
  contentSecret: string = process.env.CMS_RELEASE_DELIVERY_SECRET || '',
  previewSecret: string = process.env.CMS_PREVIEW_DELIVERY_SECRET || '',
  contentStorageRoot: string = process.env.CMS_RELEASE_STORAGE_ROOT || '',
): void {
  if (secret.length < 32 || !storageRoot || !isAbsolute(storageRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }
  if (previewSecret.length > 0 && previewSecret === secret) {
    throw new ReleaseConfigError('release_unavailable')
  }
  if (contentSecret.length > 0 && contentSecret === secret) {
    throw new ReleaseConfigError('release_unavailable')
  }
  assertSafeStorageRoot(storageRoot, checkoutRoot)
  if (contentStorageRoot) {
    if (!isAbsolute(contentStorageRoot)) {
      throw new ReleaseConfigError('release_unavailable')
    }
    if (
      samePath(storageRoot, contentStorageRoot) ||
      isNestedPath(contentStorageRoot, storageRoot) ||
      isNestedPath(storageRoot, contentStorageRoot)
    ) {
      throw new ReleaseConfigError('release_unavailable')
    }
  }
}

export async function receiveCatalogRelease(input: {
  body: Buffer
  signature: string | null
  secret: string
  storageRoot: string
  checkoutRoot?: string
  contentSecret?: string
  previewSecret?: string
  contentStorageRoot?: string
  now?: Date
  lockTimeoutMs?: number
  lockRetryMs?: number
}): Promise<{
  release_id: string
  manifest_checksum: string
  applied_at: string
  replay: boolean
}> {
  if (input.body.byteLength > CMS_CATALOG_RELEASE_MAX_BYTES) {
    throw new ReleaseRejected(413, 'snapshot_too_large')
  }
  requireCatalogReleaseConfig(
    input.secret,
    input.storageRoot,
    input.checkoutRoot,
    input.contentSecret,
    input.previewSecret,
    input.contentStorageRoot,
  )
  verifyReleaseSignature(input.body, input.signature, input.secret)

  let parsed: unknown
  try {
    parsed = JSON.parse(input.body.toString('utf8'))
  } catch {
    throw new ReleaseRejected(422, 'invalid_json')
  }

  const envelope = validateCatalogReleaseEnvelope(parsed)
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
    validateCatalogReleaseEnvelope,
  )
}

export async function getCatalogDeploymentStatus(input: {
  storageRoot: string
  checkoutRoot?: string
}): Promise<CatalogDeploymentStatus> {
  assertSafeStorageRoot(input.storageRoot, input.checkoutRoot)
  const root = await prepareStorageRoot(input.storageRoot, input.checkoutRoot)
  const active = await readActivePointer(root)
  if (active === null) {
    return { release_id: null, manifest_checksum: null, observed_at: null }
  }
  const stored = await readStoredRelease(
    root,
    active.release_id,
    validateCatalogReleaseEnvelope,
  )
  if (
    stored.release_id !== active.release_id ||
    stored.manifest_checksum !== active.manifest_checksum ||
    stored.renderer_contract !== 'worldcashbox-catalog@1'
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
export { validateCatalogReleaseEnvelope } from './validate.ts'
