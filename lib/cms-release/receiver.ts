import { ReleaseConfigError, ReleaseRejected } from './errors.ts'
import { verifyReleaseSignature } from './hmac.ts'
import {
  assertSafeStorageRoot,
  prepareStorageRoot,
  readActivePointer,
  readStoredRelease,
  storeReleaseSnapshot,
  type StoreOptions,
} from './storage.ts'
import { validateReleaseEnvelope } from './validate.ts'

export const CMS_RELEASE_MAX_BYTES = 1024 * 1024
const CMS_RELEASE_V1_MAX_BYTES = 64 * 1024

export type DeploymentStatus = {
  release_id: string | null
  manifest_checksum: string | null
  observed_at: string | null
}

export function requireReleaseConfig(
  secret: string,
  storageRoot: string,
  checkoutRoot?: string,
  previewSecret: string = process.env.CMS_PREVIEW_DELIVERY_SECRET || '',
): void {
  if (secret.length < 32 || !storageRoot) {
    throw new ReleaseConfigError('release_unavailable')
  }
  if (previewSecret.length > 0 && previewSecret === secret) {
    throw new ReleaseConfigError('release_unavailable')
  }
  assertSafeStorageRoot(storageRoot, checkoutRoot)
}

export async function receiveRelease(input: {
  body: Buffer
  signature: string | null
  secret: string
  storageRoot: string
  checkoutRoot?: string
  previewSecret?: string
  now?: Date
  lockTimeoutMs?: number
  lockRetryMs?: number
}): Promise<{
  release_id: string
  manifest_checksum: string
  applied_at: string
  replay: boolean
}> {
  if (input.body.byteLength > CMS_RELEASE_MAX_BYTES) {
    throw new ReleaseRejected(413, 'snapshot_too_large')
  }
  requireReleaseConfig(
    input.secret,
    input.storageRoot,
    input.checkoutRoot,
    input.previewSecret,
  )
  verifyReleaseSignature(input.body, input.signature, input.secret)

  let parsed: unknown
  try {
    parsed = JSON.parse(input.body.toString('utf8'))
  } catch {
    throw new ReleaseRejected(422, 'invalid_json')
  }

  const envelope = validateReleaseEnvelope(parsed)
  if (
    envelope.renderer_contract === 'worldcashbox@1' &&
    input.body.byteLength > CMS_RELEASE_V1_MAX_BYTES
  ) {
    throw new ReleaseRejected(413, 'snapshot_too_large')
  }
  const root = await prepareStorageRoot(input.storageRoot, input.checkoutRoot)
  const nowIso = (input.now ?? new Date()).toISOString().replace(/\.\d{3}Z$/, 'Z')
  const options: StoreOptions = {
    lockTimeoutMs: input.lockTimeoutMs,
    lockRetryMs: input.lockRetryMs,
  }
  return storeReleaseSnapshot(root, envelope, input.body, nowIso, options)
}

export async function getDeploymentStatus(input: {
  storageRoot: string
  checkoutRoot?: string
}): Promise<DeploymentStatus> {
  assertSafeStorageRoot(input.storageRoot, input.checkoutRoot)
  const root = await prepareStorageRoot(input.storageRoot, input.checkoutRoot)
  const active = await readActivePointer(root)
  if (active === null) {
    return { release_id: null, manifest_checksum: null, observed_at: null }
  }
  const stored = await readStoredRelease(root, active.release_id)
  if (
    stored.release_id !== active.release_id ||
    stored.manifest_checksum !== active.manifest_checksum
  ) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
  return {
    release_id: active.release_id,
    manifest_checksum: active.manifest_checksum,
    observed_at: active.applied_at,
  }
}

export { ReleaseRejected, ReleaseConfigError } from './errors.ts'
export { checksum, canonicalJson } from './canonical.ts'
export { validateReleaseEnvelope } from './validate.ts'
export { assertSafeStorageRoot, prepareStorageRoot } from './storage.ts'
