import assert from 'node:assert/strict'
import test from 'node:test'
import {
  FOLLOW_ACTIVE_RELEASE,
  isReleaseRef,
  resolveTargetReleaseId,
} from '../lib/cms-release/pin.ts'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const a = '423f1100-1cdd-4b3b-8c07-0506c7613db0'
const b = 'b3409e9b-b10b-44bd-93bd-e240866f877a'

test('release ref accepts a UUID or the follow-active keyword only', () => {
  assert.equal(isReleaseRef(FOLLOW_ACTIVE_RELEASE, UUID_RE), true)
  assert.equal(isReleaseRef(a, UUID_RE), true)
  assert.equal(isReleaseRef('', UUID_RE), false)
  assert.equal(isReleaseRef('latest', UUID_RE), false)
})

test('follow-active resolves to the active release; a stale pin is rejected', () => {
  assert.equal(resolveTargetReleaseId('active', b), b)
  assert.equal(resolveTargetReleaseId(b, b), b)
  assert.throws(
    () => resolveTargetReleaseId(a, b),
    (error) => error.code === 'deployment_corrupt',
  )
})
