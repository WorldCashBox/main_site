import { open, mkdir, readFile, rename, unlink, link, realpath, lstat, chmod, access } from 'node:fs/promises'
import { constants as fsConstants } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { ReleaseConfigError, ReleaseRejected } from './errors.ts'
import { validateReleaseEnvelope, type ReleaseEnvelope } from './validate.ts'

export type EnvelopeLike = {
  release_id: string
  release_number: number
  manifest_checksum: string
}

export type EnvelopeValidator<T extends EnvelopeLike = ReleaseEnvelope> = (value: unknown) => T

const PRODUCTION_CHECKOUT = '/var/www/worldcashbox'
const LOCK_FILE = '.activation.lock'
const DEFAULT_LOCK_TIMEOUT_MS = 5_000
const DEFAULT_LOCK_RETRY_MS = 25

const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CHECKSUM_RE = /^sha256:[0-9a-f]{64}$/i
const RFC3339_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/

const POINTER_KEYS = ['release_id', 'manifest_checksum', 'applied_at'] as const

export type ActivePointer = {
  release_id: string
  manifest_checksum: string
  applied_at: string
}

export type StoreOptions = {
  lockTimeoutMs?: number
  lockRetryMs?: number
}

function isPathInside(parent: string, child: string): boolean {
  const root = resolve(parent)
  const target = resolve(child)
  if (target === root) return true
  const prefix = root.endsWith(sep) ? root : root + sep
  return target.startsWith(prefix)
}

function isForbiddenTarget(target: string, checkoutRoot: string): boolean {
  const resolvedTarget = resolve(target)
  const resolvedCheckout = resolve(checkoutRoot)
  const forbidden = resolve(PRODUCTION_CHECKOUT)
  return (
    isPathInside(resolvedCheckout, resolvedTarget) ||
    isPathInside(forbidden, resolvedTarget) ||
    resolvedTarget === forbidden
  )
}

function exactPointerKeys(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).sort().join(',') === [...POINTER_KEYS].sort().join(',')
  )
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path, fsConstants.F_OK)
    return true
  } catch {
    return false
  }
}

async function nearestExistingAncestor(absolutePath: string): Promise<string> {
  let current = resolve(absolutePath)
  for (;;) {
    if (await pathExists(current)) return current
    const parent = dirname(current)
    if (parent === current) {
      throw new ReleaseConfigError('release_unavailable')
    }
    current = parent
  }
}

async function assertNoSymlinkComponents(absolutePath: string): Promise<void> {
  const resolved = resolve(absolutePath)
  const parts = resolved.split(sep).filter(Boolean)
  let current = resolved.startsWith(sep) ? sep : ''
  if (/^[A-Za-z]:/.test(resolved)) {
    current = parts.shift() + sep
  }
  for (const part of parts) {
    current = current ? join(current, part) : part
    try {
      const stats = await lstat(current)
      if (stats.isSymbolicLink()) {
        throw new ReleaseConfigError('release_unavailable')
      }
    } catch (error) {
      if (error instanceof ReleaseConfigError) throw error
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
      throw error
    }
  }
}

/**
 * Lexical pre-check used by config validation before any I/O mkdir.
 * Effective symlink/realpath enforcement happens in prepareStorageRoot.
 */
export function assertSafeStorageRoot(
  storageRoot: string,
  checkoutRoot = process.cwd(),
): string {
  if (!storageRoot || !isAbsolute(storageRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }
  const resolvedRoot = resolve(storageRoot)
  if (isForbiddenTarget(resolvedRoot, checkoutRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }
  return resolvedRoot
}

async function assertSafeStorageRootEffective(
  storageRoot: string,
  checkoutRoot = process.cwd(),
): Promise<string> {
  const lexical = assertSafeStorageRoot(storageRoot, checkoutRoot)
  await assertNoSymlinkComponents(lexical)

  const ancestor = await nearestExistingAncestor(lexical)
  const ancestorStats = await lstat(ancestor)
  if (ancestorStats.isSymbolicLink()) {
    throw new ReleaseConfigError('release_unavailable')
  }
  const realAncestor = await realpath(ancestor)
  if (isForbiddenTarget(realAncestor, checkoutRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }

  const rel = relative(ancestor, lexical)
  const effective =
    rel && rel !== '' ? resolve(realAncestor, rel) : resolve(realAncestor)
  if (isForbiddenTarget(effective, checkoutRoot)) {
    throw new ReleaseConfigError('release_unavailable')
  }
  return lexical
}

async function ensurePrivateDir(dir: string): Promise<void> {
  await mkdir(dir, { recursive: true, mode: 0o700 })
  await chmod(dir, 0o700)
  const stats = await lstat(dir)
  if (stats.isSymbolicLink()) {
    throw new ReleaseConfigError('release_unavailable')
  }
}

async function writeExclusiveFsynced(
  path: string,
  data: Buffer | string,
  mode: number,
): Promise<void> {
  const handle = await open(path, 'wx', mode)
  try {
    if (typeof data === 'string') {
      await handle.writeFile(data, 'utf8')
    } else {
      await handle.writeFile(data)
    }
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

function lockPath(root: string): string {
  return join(root, LOCK_FILE)
}

async function assertUnderRoot(root: string, candidate: string): Promise<string> {
  const resolvedRoot = await realpath(root).catch(() => resolve(root))
  const resolvedCandidate = resolve(candidate)
  if (!isPathInside(resolvedRoot, resolvedCandidate)) {
    throw new ReleaseRejected(500, 'storage_error')
  }
  return resolvedCandidate
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms))
}

async function withActivationLock<T>(
  root: string,
  options: StoreOptions,
  fn: () => Promise<T>,
): Promise<T> {
  const path = await assertUnderRoot(root, lockPath(root))
  const timeoutMs = options.lockTimeoutMs ?? DEFAULT_LOCK_TIMEOUT_MS
  const retryMs = options.lockRetryMs ?? DEFAULT_LOCK_RETRY_MS
  const deadline = Date.now() + timeoutMs
  let handle: Awaited<ReturnType<typeof open>> | null = null

  while (handle === null) {
    try {
      handle = await open(path, 'wx', 0o600)
      await chmod(path, 0o600)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      if (Date.now() >= deadline) {
        throw new ReleaseRejected(503, 'activation_busy')
      }
      await sleep(retryMs)
    }
  }

  try {
    return await fn()
  } finally {
    await handle.close().catch(() => undefined)
    await unlink(path).catch(() => undefined)
  }
}

export async function prepareStorageRoot(
  storageRoot: string,
  checkoutRoot?: string,
): Promise<string> {
  const root = await assertSafeStorageRootEffective(storageRoot, checkoutRoot)
  await ensurePrivateDir(root)

  const realRoot = await realpath(root)
  if (isForbiddenTarget(realRoot, checkoutRoot ?? process.cwd())) {
    throw new ReleaseConfigError('release_unavailable')
  }
  await assertNoSymlinkComponents(realRoot)

  await ensurePrivateDir(join(root, 'releases'))
  return root
}

export async function readActivePointer(root: string): Promise<ActivePointer | null> {
  try {
    const raw = await readFile(activePath(root), 'utf8')
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw new ReleaseRejected(503, 'deployment_corrupt')
    }
    if (!exactPointerKeys(parsed)) {
      throw new ReleaseRejected(503, 'deployment_corrupt')
    }
    if (
      typeof parsed.release_id !== 'string' ||
      !ID_RE.test(parsed.release_id) ||
      typeof parsed.manifest_checksum !== 'string' ||
      !CHECKSUM_RE.test(parsed.manifest_checksum) ||
      typeof parsed.applied_at !== 'string' ||
      !RFC3339_RE.test(parsed.applied_at) ||
      Number.isNaN(Date.parse(parsed.applied_at))
    ) {
      throw new ReleaseRejected(503, 'deployment_corrupt')
    }
    return {
      release_id: parsed.release_id,
      manifest_checksum: parsed.manifest_checksum,
      applied_at: parsed.applied_at,
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    if (error instanceof ReleaseRejected) throw error
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
}

export async function readStoredRelease<T extends EnvelopeLike = ReleaseEnvelope>(
  root: string,
  releaseId: string,
  validate: EnvelopeValidator<T> = validateReleaseEnvelope as unknown as EnvelopeValidator<T>,
): Promise<T> {
  const path = await assertUnderRoot(root, releasePath(root, releaseId))
  try {
    const raw = await readFile(path)
    let parsed: unknown
    try {
      parsed = JSON.parse(raw.toString('utf8'))
    } catch {
      throw new ReleaseRejected(503, 'deployment_corrupt')
    }
    const envelope = validate(parsed)
    if (envelope.release_id !== releaseId) {
      throw new ReleaseRejected(503, 'deployment_corrupt')
    }
    return envelope
  } catch (error) {
    if (error instanceof ReleaseRejected) throw error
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

async function publishExactSnapshot(
  root: string,
  releaseId: string,
  body: Buffer,
): Promise<boolean> {
  const finalPath = await assertUnderRoot(root, releasePath(root, releaseId))
  const tempPath = join(root, 'releases', `.${releaseId}.${process.pid}.${randomUUID()}.tmp`)
  await assertUnderRoot(root, tempPath)

  await writeExclusiveFsynced(tempPath, body, 0o600)
  try {
    try {
      await link(tempPath, finalPath)
      return true
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      const existing = await readFile(finalPath)
      if (!existing.equals(body)) {
        throw new ReleaseRejected(409, 'release_replay_conflict')
      }
      return false
    }
  } finally {
    await unlink(tempPath).catch(() => undefined)
  }
}

async function loadValidatedActive<T extends EnvelopeLike>(
  root: string,
  validate: EnvelopeValidator<T>,
): Promise<{ pointer: ActivePointer; envelope: T } | null> {
  const pointer = await readActivePointer(root)
  if (pointer === null) return null
  const envelope = await readStoredRelease(root, pointer.release_id, validate)
  if (
    envelope.release_id !== pointer.release_id ||
    envelope.manifest_checksum !== pointer.manifest_checksum
  ) {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
  return { pointer, envelope }
}

export type StoreResult = {
  release_id: string
  manifest_checksum: string
  applied_at: string
  replay: boolean
}

export async function storeReleaseSnapshot<T extends EnvelopeLike>(
  root: string,
  envelope: T,
  body: Buffer,
  nowIso: string,
  options: StoreOptions = {},
  validate: EnvelopeValidator<T> = validateReleaseEnvelope as unknown as EnvelopeValidator<T>,
): Promise<StoreResult> {
  return withActivationLock(root, options, async () => {
    const active = await loadValidatedActive(root, validate)

    if (active) {
      const sameRelease = envelope.release_id === active.envelope.release_id
      if (!sameRelease && envelope.release_number < active.envelope.release_number) {
        throw new ReleaseRejected(409, 'stale_release')
      }
      if (!sameRelease && envelope.release_number === active.envelope.release_number) {
        throw new ReleaseRejected(409, 'release_number_conflict')
      }
    }

    const created = await publishExactSnapshot(root, envelope.release_id, body)
    const appliedAt = await writeAppliedAtOnce(root, envelope.release_id, nowIso)

    const alreadyActive =
      active !== null &&
      active.pointer.release_id === envelope.release_id &&
      active.pointer.manifest_checksum === envelope.manifest_checksum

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
      applied_at: alreadyActive && active ? active.pointer.applied_at : appliedAt,
      replay: !created || alreadyActive,
    }
  })
}
