import { ReleaseConfigError, ReleaseRejected } from '../cms-release/errors.ts'
import { resolveTargetReleaseId } from '../cms-release/pin.ts'
import {
  prepareStorageRoot,
  readActivePointer,
  readStoredRelease,
} from '../cms-release/storage.ts'
import type { CmsPublicModel } from './model.ts'
import { mapReleaseToPublicModel } from './map-release.ts'

type CacheEntry = {
  releaseId: string
  manifestChecksum: string
  model: CmsPublicModel
}

let cache: CacheEntry | null = null

export function clearCmsPublicSnapshotCache(): void {
  cache = null
}

export type ReadPinnedSnapshotInput = {
  storageRoot: string
  releaseId: string
  checkoutRoot?: string
}

export async function readPinnedPublicSnapshot(
  input: ReadPinnedSnapshotInput,
): Promise<CmsPublicModel> {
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

  const envelope = await readStoredRelease(root, releaseId)
  if (
    envelope.release_id !== releaseId ||
    envelope.manifest_checksum !== active.manifest_checksum ||
    envelope.renderer_contract !== 'worldcashbox@2'
  ) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }

  const model = mapReleaseToPublicModel(envelope)
  cache = {
    releaseId: model.release_id,
    manifestChecksum: model.manifest_checksum,
    model,
  }
  return model
}

export function reasonFromPublicReaderError(error: unknown): string {
  if (error instanceof ReleaseConfigError) return error.code
  if (error instanceof ReleaseRejected) return error.code
  if (error instanceof Error && error.message) return 'reader_error'
  return 'reader_error'
}
