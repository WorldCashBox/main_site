import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import test from 'node:test'
import { verifyPreviewToken } from '../lib/cms-preview-token.ts'

const secret = 'preview-test-secret-with-at-least-32-characters'
const previewId = '11111111-1111-4111-8111-111111111111'
const build = 'a'.repeat(40)

function sign(claims) {
  const encoded = Buffer.from(JSON.stringify(claims)).toString('base64url')
  const key = createHmac('sha256', secret).update('preview-url:v1').digest()
  const mac = createHmac('sha256', key).update(encoded).digest('base64url')
  return `${encoded}.${mac}`
}

test('preview token is bound to audience, build, ID and expiry', () => {
  const now = Date.now()
  const claims = {
    aud: 'worldcashbox-preview', org_id: 'wcb', site_key: 'worldcashbox',
    preview_id: previewId, renderer_build: build, exp: Math.floor((now + 300_000) / 1000),
  }
  const token = sign(claims)
  assert.equal(verifyPreviewToken(token, previewId, build, secret, now)?.preview_id, previewId)
  assert.equal(verifyPreviewToken(token, '22222222-2222-4222-8222-222222222222', build, secret, now), null)
  assert.equal(verifyPreviewToken(token, previewId, 'b'.repeat(40), secret, now), null)
  assert.equal(verifyPreviewToken(token + 'x', previewId, build, secret, now), null)
  assert.equal(verifyPreviewToken(sign({ ...claims, exp: Math.floor((now - 1000) / 1000) }),
    previewId, build, secret, now), null)
})
