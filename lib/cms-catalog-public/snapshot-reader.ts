import { ReleaseConfigError, ReleaseRejected } from '../cms-release/errors.ts'
import { resolveTargetReleaseId } from '../cms-release/pin.ts'
import {
  prepareStorageRoot,
  readActivePointer,
  readStoredRelease,
} from '../cms-release/storage.ts'
import { validateCatalogReleaseEnvelope } from '../cms-catalog-release/validate.ts'
import type { CmsCatalogPublicModel } from './model.ts'
import { mapCatalogReleaseToPublicModel } from './map-release.ts'

type CacheEntry = {
  releaseId: string
  manifestChecksum: string
  model: CmsCatalogPublicModel
}

let cache: CacheEntry | null = null

export function clearCmsCatalogPublicSnapshotCache(): void {
  cache = null
}

export type ReadPinnedCatalogSnapshotInput = {
  storageRoot: string
  releaseId: string
  checkoutRoot?: string
}

export async function readPinnedCatalogSnapshot(
  input: ReadPinnedCatalogSnapshotInput,
): Promise<CmsCatalogPublicModel> {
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
    validateCatalogReleaseEnvelope,
  )
  if (
    envelope.release_id !== releaseId ||
    envelope.manifest_checksum !== active.manifest_checksum ||
    envelope.renderer_contract !== 'worldcashbox-catalog@1'
  ) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }

  const model = mapCatalogReleaseToPublicModel(envelope)
  cache = {
    releaseId: model.release_id,
    manifestChecksum: model.manifest_checksum,
    model,
  }
  return model
}

export function reasonFromCatalogPublicReaderError(error: unknown): string {
  if (error instanceof ReleaseConfigError) return error.code
  if (error instanceof ReleaseRejected) return error.code
  if (error instanceof Error && error.message) return 'reader_error'
  return 'reader_error'
}
