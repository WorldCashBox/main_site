import { requireCmsPublicConfig, type CmsPublicConfig } from './config.ts'
import type { PublicRenderSource, PublicRenderStatus } from './model.ts'
import {
  readPinnedPublicSnapshot,
  reasonFromPublicReaderError,
} from './snapshot-reader.ts'

export type ResolvePublicSourceInput = {
  env?: NodeJS.ProcessEnv
  checkoutRoot?: string
  logFallback?: (event: {
    mode: string
    release_id: string | null
    reason: string
  }) => void
}

function logDefault(event: {
  mode: string
  release_id: string | null
  reason: string
}): void {
  console.error(
    JSON.stringify({
      event: 'cms_public_fallback',
      mode: event.mode,
      release_id: event.release_id,
      reason: event.reason,
    }),
  )
}

export async function resolvePublicRenderSource(
  input: ResolvePublicSourceInput = {},
): Promise<PublicRenderSource> {
  const env = input.env ?? process.env
  const logFallback = input.logFallback ?? logDefault

  let config: CmsPublicConfig
  try {
    config = requireCmsPublicConfig(env, input.checkoutRoot)
  } catch (error) {
    const reason = reasonFromPublicReaderError(error)
    if ((env.CMS_PUBLIC_RENDER_MODE || 'legacy').trim().toLowerCase() !== 'legacy') {
      logFallback({
        mode: env.CMS_PUBLIC_RENDER_MODE || 'legacy',
        release_id: env.CMS_PUBLIC_RELEASE_ID || null,
        reason,
      })
      return { kind: 'legacy', status: 'legacy_fallback', reason }
    }
    return { kind: 'legacy', status: 'legacy' }
  }

  if (config.mode === 'legacy') {
    return { kind: 'legacy', status: 'legacy' }
  }

  try {
    const model = await readPinnedPublicSnapshot({
      storageRoot: config.storageRoot!,
      releaseId: config.releaseId!,
      checkoutRoot: input.checkoutRoot,
    })
    if (config.mode === 'shadow') {
      return { kind: 'legacy', status: 'legacy' }
    }
    return { kind: 'cms', status: 'cms', model }
  } catch (error) {
    const reason = reasonFromPublicReaderError(error)
    logFallback({
      mode: config.mode,
      release_id: config.releaseId,
      reason,
    })
    return { kind: 'legacy', status: 'legacy_fallback', reason }
  }
}

export async function getPublicRenderHealthStatus(
  input: ResolvePublicSourceInput = {},
): Promise<PublicRenderStatus> {
  const source = await resolvePublicRenderSource({
    ...input,
    logFallback: () => undefined,
  })
  return source.status
}
