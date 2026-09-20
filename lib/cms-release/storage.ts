import { open, mkdir, readFile, rename, unlink, link, realpath, lstat, chmod } from 'node:fs/promises'
import { isAbsolute, join, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { ReleaseConfigError, ReleaseRejected } from './errors.ts'
import type { ReleaseEnvelope } from './validate.ts'
import { canonicalJson } from './canonical.ts'

const PRODUCTION_CHECKOUT = '/var/www/worldcashbox'

export type ActivePointer = {
  release_id: string
  manifest_checksum: string
  applied_at: string
}

function isPathInside(parent: string, child: string): boolean {
  const root = resolve(parent)
  const target = resolve(child)
  if (target === root) return true
  const prefix = root.endsWith(sep) ? root : root + sep
  return target.startsWith(prefix)
}

export function assertSafeStorageRoot(
  storageRoot: string,
  checkoutRoot = process.cwd(),
): string {
  if (!storageRoot || !isAbsolute(storageRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }
  const resolvedRoot = resolve(storageRoot)
  const resolvedCheckout = resolve(checkoutRoot)
  if (isPathInside(resolvedCheckout, resolvedRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }
  const forbidden = resolve(PRODUCTION_CHECKOUT)
  if (isPathInside(forbidden, resolvedRoot) || resolvedRoot === forbidden) {
    throw new ReleaseConfigError('release_unavailable')
  }
  return resolvedRoot
}

async function ensurePrivateDir(dir: string): Promise<void> {
  await mkdir(dir, { recursive: true, mode: 0o700 })
  await chmod(dir, 0o700)
  const stats = await lstat(dir)
  if (stats.isSymbolicLink()) {
    throw new ReleaseConfigError('release_unavailable')
  }
}

async function writeExclusiveFsynced(path: string, data: string, mode: number): Promise<void> {
  const handle = await open(path, 'wx', mode)
  try {
    await handle.writeFile(data, 'utf8')
    await handle.sync()
  } finally {
    await handle.close()
  }
  await chmod(path, mode)
}

function releasePath(root: string, releaseId: string): string {
  return join(root, 'releases', `${releaseId}.json`)
}

function appliedAtPath(root: string, releaseId: string): string {
  return join(root, 'releases', `${releaseId}.applied_at`)
}

function activePath(root: string): string {
  return join(root, 'active.json')
}

async function assertUnderRoot(root: string, candidate: string): Promise<string> {
  const resolvedRoot = await realpath(root).catch(() => resolve(root))
  const resolvedCandidate = resolve(candidate)
  if (!isPathInside(resolvedRoot, resolvedCandidate)) {
    throw new ReleaseRejected(500, 'storage_error')
  }
  return resolvedCandidate
}

export async function prepareStorageRoot(storageRoot: string, checkoutRoot?: string): Promise<string> {
  const root = assertSafeStorageRoot(storageRoot, checkoutRoot)
  await ensurePrivateDir(root)
  await ensurePrivateDir(join(root, 'releases'))
  return root
}

export async function readActivePointer(root: string): Promise<ActivePointer | null> {
  try {
    const raw = await readFile(activePath(root), 'utf8')
    const parsed = JSON.parse(raw) as unknown
    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      typeof (parsed as ActivePointer).release_id !== 'string' ||
      typeof (parsed as ActivePointer).manifest_checksum !== 'string' ||
      typeof (parsed as ActivePointer).applied_at !== 'string'
    ) {
      throw new ReleaseRejected(503, 'deployment_corrupt')
    }
    return parsed as ActivePointer
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    if (error instanceof ReleaseRejected) throw error
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
}

export async function readStoredRelease(root: string, releaseId: string): Promise<ReleaseEnvelope> {
  const path = await assertUnderRoot(root, releasePath(root, releaseId))
  try {
    const raw = await readFile(path, 'utf8')
    return JSON.parse(raw) as ReleaseEnvelope
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new ReleaseRejected(503, 'deployment_corrupt')
    }
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
}

async function readAppliedAt(root: string, releaseId: string): Promise<string | null> {
  try {
    const raw = (await readFile(appliedAtPath(root, releaseId), 'utf8')).trim()
    return raw || null
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
}

async function writeAppliedAtOnce(root: string, releaseId: string, appliedAt: string): Promise<string> {
  const path = await assertUnderRoot(root, appliedAtPath(root, releaseId))
  try {
    await writeExclusiveFsynced(path, `${appliedAt}\n`, 0o600)
    return appliedAt
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    const existing = await readAppliedAt(root, releaseId)
    if (!existing) throw new ReleaseRejected(500, 'storage_error')
    return existing
  }
}

async function writeActivePointer(root: string, pointer: ActivePointer): Promise<void> {
  const finalPath = await assertUnderRoot(root, activePath(root))
  const tempPath = join(root, `.active.${process.pid}.${randomUUID()}.tmp`)
  await assertUnderRoot(root, tempPath)
  const payload = `${JSON.stringify(pointer)}\n`
  await writeExclusiveFsynced(tempPath, payload, 0o600)
  try {
    await rename(tempPath, finalPath)
  } catch (error) {
    await unlink(tempPath).catch(() => undefined)
    throw error
  }
}

export type StoreResult = {
  release_id: string
  manifest_checksum: string
  applied_at: string
  replay: boolean
}

export async function storeReleaseSnapshot(
  root: string,
  envelope: ReleaseEnvelope,
  nowIso: string,
): Promise<StoreResult> {
  const finalPath = await assertUnderRoot(root, releasePath(root, envelope.release_id))
  const tempPath = join(
    root,
    'releases',
    `.${envelope.release_id}.${process.pid}.${randomUUID()}.tmp`,
  )
  await assertUnderRoot(root, tempPath)
  const serialized = `${JSON.stringify(envelope)}\n`

  let created = false
  await writeExclusiveFsynced(tempPath, serialized, 0o600)
  try {
    try {
      await link(tempPath, finalPath)
      created = true
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      const existingRaw = await readFile(finalPath, 'utf8')
      let existing: unknown
      try {
        existing = JSON.parse(existingRaw)
      } catch {
        throw new ReleaseRejected(409, 'release_replay_conflict')
      }
      if (canonicalJson(existing) !== canonicalJson(envelope)) {
        throw new ReleaseRejected(409, 'release_replay_conflict')
      }
    }
  } finally {
    await unlink(tempPath).catch(() => undefined)
  }

  const appliedAt = await writeAppliedAtOnce(root, envelope.release_id, nowIso)

  const active = await readActivePointer(root).catch((error) => {
    if (error instanceof ReleaseRejected && error.code === 'deployment_corrupt') {
      return null
    }
    throw error
  })

  const alreadyActive =
    active !== null &&
    active.release_id === envelope.release_id &&
    active.manifest_checksum === envelope.manifest_checksum

  if (!alreadyActive) {
    await writeActivePointer(root, {
      release_id: envelope.release_id,
      manifest_checksum: envelope.manifest_checksum,
      applied_at: appliedAt,
    })
  }

  return {
    release_id: envelope.release_id,
    manifest_checksum: envelope.manifest_checksum,
    applied_at: appliedAt,
    replay: !created,
  }
}
