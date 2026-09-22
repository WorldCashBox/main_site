import {
  requireCmsBlogPublicConfig,
  type CmsBlogPublicConfig,
} from './config.ts'
import type {
  BlogPublicRenderSource,
  BlogPublicRenderStatus,
} from './model.ts'
import {
  readPinnedBlogSnapshot,
  reasonFromBlogPublicReaderError,
} from './snapshot-reader.ts'

export type ResolveBlogPublicSourceInput = {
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
      event: 'cms_blog_public_fallback',
      mode: event.mode,
      release_id: event.release_id,
      reason: event.reason,
    }),
  )
}

export async function resolveBlogPublicRenderSource(
  input: ResolveBlogPublicSourceInput = {},
): Promise<BlogPublicRenderSource> {
  const env = input.env ?? process.env
  const logFallback = input.logFallback ?? logDefault

  let config: CmsBlogPublicConfig
  try {
    config = requireCmsBlogPublicConfig(env, input.checkoutRoot)
  } catch (error) {
    const reason = reasonFromBlogPublicReaderError(error)
    if (
      (env.CMS_BLOG_PUBLIC_RENDER_MODE || 'legacy').trim().toLowerCase() !==
      'legacy'
    ) {
      logFallback({
        mode: env.CMS_BLOG_PUBLIC_RENDER_MODE || 'legacy',
        release_id: env.CMS_BLOG_PUBLIC_RELEASE_ID || null,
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
    const model = await readPinnedBlogSnapshot({
      storageRoot: config.storageRoot!,
      releaseId: config.releaseId!,
      checkoutRoot: input.checkoutRoot,
    })
    if (config.mode === 'shadow') {
      return { kind: 'legacy', status: 'legacy' }
    }
    return { kind: 'cms', status: 'cms', model }
  } catch (error) {
    const reason = reasonFromBlogPublicReaderError(error)
    logFallback({
      mode: config.mode,
      release_id: config.releaseId,
      reason,
    })
    return { kind: 'legacy', status: 'legacy_fallback', reason }
  }
}

export async function getBlogPublicRenderHealthStatus(
  input: ResolveBlogPublicSourceInput = {},
): Promise<BlogPublicRenderStatus> {
  const source = await resolveBlogPublicRenderSource({
    ...input,
    logFallback: () => undefined,
  })
  return source.status
}
