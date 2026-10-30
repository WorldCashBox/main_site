import { ReleaseRejected } from './errors.ts'

/**
 * `*_RELEASE_ID=active` makes a public reader follow whatever release the
 * receiver last stored as active, so a delivered release goes live without
 * a manual env edit. An explicit UUID still pins and is rejected when it is
 * not the active release.
 */
export const FOLLOW_ACTIVE_RELEASE = 'active'

export function isReleaseRef(value: string, uuidPattern: RegExp): boolean {
  return value === FOLLOW_ACTIVE_RELEASE || uuidPattern.test(value)
}

export function resolveTargetReleaseId(
  ref: string,
  activeReleaseId: string,
): string {
  if (ref === FOLLOW_ACTIVE_RELEASE || ref === activeReleaseId) {
    return activeReleaseId
  }
  throw new ReleaseRejected(503, 'deployment_corrupt')
}
