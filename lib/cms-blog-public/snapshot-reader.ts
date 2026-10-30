import { ReleaseConfigError, ReleaseRejected } from '../cms-release/errors.ts'
import { resolveTargetReleaseId } from '../cms-release/pin.ts'
import {
  prepareStorageRoot,
  readActivePointer,
  readStoredRelease,
} from '../cms-release/storage.ts'
import { validateBlogReleaseEnvelope } from '../cms-blog-release/validate.ts'
import type { CmsBlogPublicModel } from './model.ts'
import { mapBlogReleaseToPublicModel } from './map-release.ts'

type CacheEntry = {
  releaseId: string
  manifestChecksum: string
  model: CmsBlogPublicModel
}

let cache: CacheEntry | null = null

export function clearCmsBlogPublicSnapshotCache(): void {
  cache = null
}

export type ReadPinnedBlogSnapshotInput = {
  storageRoot: string
  releaseId: string
  checkoutRoot?: string
}

export async function readPinnedBlogSnapshot(
  input: ReadPinnedBlogSnapshotInput,
): Promise<CmsBlogPublicModel> {
  const root = await prepareStorageRoot(input.storageRoot, input.checkoutRoot)
  const active = await readActivePointer(root)
  if (active === null) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
  const releaseId = resolveTargetReleaseId(input.releaseId, active.release_id)

  if (
    cache &&
    cache.releaseId === releaseId &&
    cache.manifestChecksum === active.manifest_checksum
  ) {
    return cache.model
  }

  const envelope = await readStoredRelease(
    root,
    releaseId,
    validateBlogReleaseEnvelope,
  )
  if (
    envelope.release_id !== releaseId ||
    envelope.manifest_checksum !== active.manifest_checksum ||
    envelope.renderer_contract !== 'worldcashbox-blog@1'
  ) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }

  const model = mapBlogReleaseToPublicModel(envelope)
  cache = {
    releaseId: model.release_id,
    manifestChecksum: model.manifest_checksum,
    model,
  }
  return model
}

export function reasonFromBlogPublicReaderError(error: unknown): string {
  if (error instanceof ReleaseConfigError) return error.code
  if (error instanceof ReleaseRejected) return error.code
  return 'reader_error'
}
