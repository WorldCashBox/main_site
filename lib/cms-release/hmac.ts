import { createHmac, timingSafeEqual } from 'node:crypto'
import { ReleaseRejected } from './errors.ts'

const HEX_RE = /^[0-9a-f]{64}$/i

export function verifyReleaseSignature(
  body: Buffer,
  signature: string | null,
  secret: string,
): void {
  if (secret.length < 32 || !signature?.startsWith('sha256=')) {
    throw new ReleaseRejected(401, 'invalid_signature')
  }
  const hex = signature.slice('sha256='.length)
  if (!HEX_RE.test(hex)) {
    throw new ReleaseRejected(401, 'invalid_signature')
  }
  const actual = Buffer.from(hex, 'hex')
  const expected = createHmac('sha256', secret).update(body).digest()
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    throw new ReleaseRejected(401, 'invalid_signature')
  }
}
