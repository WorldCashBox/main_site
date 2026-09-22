import {
  requireCmsCatalogPublicConfig,
  type CmsCatalogPublicConfig,
} from './config.ts'
import type {
  CatalogPublicRenderSource,
  CatalogPublicRenderStatus,
} from './model.ts'
import {
  readPinnedCatalogSnapshot,
  reasonFromCatalogPublicReaderError,
} from './snapshot-reader.ts'

export type ResolveCatalogPublicSourceInput = {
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
      event: 'cms_catalog_public_fallback',
      mode: event.mode,
      release_id: event.release_id,
      reason: event.reason,
    }),
  )
}

export async function resolveCatalogPublicRenderSource(
  input: ResolveCatalogPublicSourceInput = {},
): Promise<CatalogPublicRenderSource> {
  const env = input.env ?? process.env
  const logFallback = input.logFallback ?? logDefault

  let config: CmsCatalogPublicConfig
  try {
    config = requireCmsCatalogPublicConfig(env, input.checkoutRoot)
  } catch (error) {
    const reason = reasonFromCatalogPublicReaderError(error)
    if (
      (env.CMS_CATALOG_PUBLIC_RENDER_MODE || 'legacy').trim().toLowerCase() !==
      'legacy'
    ) {
      logFallback({
        mode: env.CMS_CATALOG_PUBLIC_RENDER_MODE || 'legacy',
        release_id: env.CMS_CATALOG_PUBLIC_RELEASE_ID || null,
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
    const model = await readPinnedCatalogSnapshot({
      storageRoot: config.storageRoot!,
      releaseId: config.releaseId!,
      checkoutRoot: input.checkoutRoot,
    })
    if (config.mode === 'shadow') {
      return { kind: 'legacy', status: 'legacy' }
    }
    return { kind: 'cms', status: 'cms', model }
  } catch (error) {
    const reason = reasonFromCatalogPublicReaderError(error)
    logFallback({
      mode: config.mode,
      release_id: config.releaseId,
      reason,
    })
    return { kind: 'legacy', status: 'legacy_fallback', reason }
  }
}

export async function getCatalogPublicRenderHealthStatus(
  input: ResolveCatalogPublicSourceInput = {},
): Promise<CatalogPublicRenderStatus> {
  const source = await resolveCatalogPublicRenderSource({
    ...input,
    logFallback: () => undefined,
  })
  return source.status
}
