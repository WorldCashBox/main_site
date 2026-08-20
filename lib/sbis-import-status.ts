import { readFile, writeFile, mkdir } from 'fs/promises'
import { dirname, join } from 'path'
import type { SbisImportStatus } from '@/lib/sbis-import-types'

export type { SbisImportStatus } from '@/lib/sbis-import-types'

const statusPath = join(process.cwd(), 'data', 'sbis-import-status.json')

declare global {
  // eslint-disable-next-line no-var
  var __sbisImportJob: Promise<void> | undefined
}

const idleStatus = (): SbisImportStatus => ({
  status: 'idle',
  phase: 'idle',
  percent: 0,
  message: 'Импорт не запущен',
})

export async function readImportStatus(): Promise<SbisImportStatus> {
  try {
    const content = await readFile(statusPath, 'utf-8')
    const status = JSON.parse(content) as SbisImportStatus
    if (
      status.status === 'running' &&
      !globalThis.__sbisImportJob &&
      status.startedAt
    ) {
      const ageMs = Date.now() - Date.parse(status.startedAt)
      // После рестарта PM2 фоновая задача пропадает
      if (Number.isFinite(ageMs) && ageMs > 60_000) {
        return {
          ...status,
          status: 'error',
          phase: 'interrupted',
          message: 'Импорт прерван (перезапуск сервера). Можно запустить снова.',
          error: 'interrupted',
          finishedAt: new Date().toISOString(),
        }
      }
    }
    return status
  } catch {
    return idleStatus()
  }
}

export async function writeImportStatus(
  patch: Partial<SbisImportStatus> &
    Pick<SbisImportStatus, 'status' | 'phase' | 'percent' | 'message'>
): Promise<SbisImportStatus> {
  const current = await readImportStatus().catch(idleStatus)
  const next: SbisImportStatus = {
    ...current,
    ...patch,
  }
  await mkdir(dirname(statusPath), { recursive: true })
  await writeFile(statusPath, JSON.stringify(next, null, 2), 'utf-8')
  return next
}

export function isImportJobRunning(): boolean {
  return Boolean(globalThis.__sbisImportJob)
}

export function setImportJob(job: Promise<void> | undefined): void {
  globalThis.__sbisImportJob = job
}
