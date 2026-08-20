export type SbisImportStatus = {
  status: 'idle' | 'running' | 'done' | 'error'
  phase: string
  percent: number
  message: string
  startedAt?: string
  finishedAt?: string
  stats?: Record<string, unknown>
  error?: string
}
