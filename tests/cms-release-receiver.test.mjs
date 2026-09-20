import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { open, mkdir, mkdtemp, readFile, rm, symlink, unlink, writeFile, stat, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  assertSafeStorageRoot,
  checksum,
  getDeploymentStatus,
  prepareStorageRoot,
  receiveRelease,
  requireReleaseConfig,
  validateReleaseEnvelope,
  ReleaseConfigError,
} from '../lib/cms-release/receiver.ts'

const secret = 'release-test-secret-with-at-least-32-characters!!'

function heroPayload() {
  return {
    hero: {
      eyebrow: 'Тест',
      title_line_1: 'Кассовое оборудование',
      title_line_2: 'и POS-системы',
      lead: 'Продажа и настройка',
      supporting_line: 'Полная интеграция',
      primary_cta_label: 'Получить консультацию',
      secondary_cta_label: 'Смотреть каталог',
      benefits: [
        { key: 'equipment_selection', text: 'Подбор' },
        { key: 'one_stop_solution', text: 'Одно окно' },
        { key: 'turnkey_integration', text: 'Под ключ' },
      ],
    },
  }
}

function sampleEnvelope(overrides = {}) {
  const payload = heroPayload()
  const entry = {
    content_type: 'page.home',
    entry_key: 'route:/',
    schema_version: 1,
    revision_id: randomUUID(),
    payload_checksum: checksum(payload),
    payload,
  }
  const base = {
    release_id: randomUUID(),
    org_id: 'wcb',
    site_key: 'worldcashbox',
    environment: 'production',
    release_number: 1,
    renderer_contract: 'worldcashbox@1',
    entries: [entry],
    assets: [],
    created_at: '2026-09-20T12:00:00Z',
    ...overrides,
  }
  if (!base.manifest_checksum) {
    const { manifest_checksum: _ignored, ...unsigned } = base
    base.manifest_checksum = checksum(unsigned)
  }
  return base
}

function signBody(body) {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
}

function signed(envelope) {
  const body = Buffer.from(JSON.stringify(envelope))
  return [body, signBody(body)]
}

async function withStore(run) {
  const checkout = await mkdtemp(join(tmpdir(), 'wcb-release-checkout-'))
  const storage = await mkdtemp(join(tmpdir(), 'wcb-release-store-'))
  try {
    return await run(storage, checkout)
  } finally {
    await rm(storage, { recursive: true, force: true })
    await rm(checkout, { recursive: true, force: true })
  }
}

test('first apply then identical replay', async () => {
  await withStore(async (storage, checkout) => {
    const [body, signature] = signed(sampleEnvelope())
    const first = await receiveRelease({ body, signature, secret, storageRoot: storage, checkoutRoot: checkout })
    const second = await receiveRelease({ body, signature, secret, storageRoot: storage, checkoutRoot: checkout })
    assert.equal(first.replay, false)
    assert.equal(second.replay, true)
    assert.equal(first.release_id, second.release_id)
    assert.equal(first.applied_at, second.applied_at)
    const rootStat = await stat(storage)
    const fileStat = await stat(join(storage, 'releases', `${first.release_id}.json`))
    assert.equal(rootStat.mode & 0o777, 0o700)
    assert.equal(fileStat.mode & 0o777, 0o600)
    const storedBytes = await readFile(join(storage, 'releases', `${first.release_id}.json`))
    assert.ok(storedBytes.equals(body))
  })
})

test('semantically equal body with different bytes is 409 and keeps snapshot', async () => {
  await withStore(async (storage, checkout) => {
    const envelope = sampleEnvelope()
    const [body, signature] = signed(envelope)
    await receiveRelease({ body, signature, secret, storageRoot: storage, checkoutRoot: checkout })

    const reordered = {
      manifest_checksum: envelope.manifest_checksum,
      created_at: envelope.created_at,
      assets: envelope.assets,
      entries: envelope.entries,
      renderer_contract: envelope.renderer_contract,
      release_number: envelope.release_number,
      environment: envelope.environment,
      site_key: envelope.site_key,
      org_id: envelope.org_id,
      release_id: envelope.release_id,
    }
    const pretty = Buffer.from(JSON.stringify(reordered, null, 2))
    assert.notEqual(pretty.equals(body), true)
    validateReleaseEnvelope(JSON.parse(pretty.toString('utf8')))
    const prettySig = signBody(pretty)

    await assert.rejects(
      receiveRelease({
        body: pretty,
        signature: prettySig,
        secret,
        storageRoot: storage,
        checkoutRoot: checkout,
      }),
      (error) => error.code === 'release_replay_conflict' && error.status === 409,
    )

    const storedBytes = await readFile(join(storage, 'releases', `${envelope.release_id}.json`))
    assert.ok(storedBytes.equals(body))
  })
})

test('changed replay returns 409 and keeps original bytes', async () => {
  await withStore(async (storage, checkout) => {
    const original = sampleEnvelope()
    const [body, signature] = signed(original)
    await receiveRelease({ body, signature, secret, storageRoot: storage, checkoutRoot: checkout })
    const modified = structuredClone(original)
    modified.entries[0].payload.hero.lead = 'Другой текст'
    modified.entries[0].payload_checksum = checksum(modified.entries[0].payload)
    const { manifest_checksum: _old, ...unsigned } = modified
    modified.manifest_checksum = checksum(unsigned)
    const [changedBody, changedSignature] = signed(modified)
    await assert.rejects(
      receiveRelease({
        body: changedBody,
        signature: changedSignature,
        secret,
        storageRoot: storage,
        checkoutRoot: checkout,
      }),
      { code: 'release_replay_conflict' },
    )
    const stored = await readFile(join(storage, 'releases', `${original.release_id}.json`))
    assert.ok(stored.equals(body))
  })
})

test('rejects missing/bad HMAC, oversized body and malformed JSON', async () => {
  await withStore(async (storage, checkout) => {
    const envelope = sampleEnvelope()
    const [body, signature] = signed(envelope)
    await assert.rejects(
      receiveRelease({ body, signature: null, secret, storageRoot: storage, checkoutRoot: checkout }),
      { code: 'invalid_signature' },
    )
    await assert.rejects(
      receiveRelease({
        body,
        signature: `sha256=${'0'.repeat(64)}`,
        secret,
        storageRoot: storage,
        checkoutRoot: checkout,
      }),
      { code: 'invalid_signature' },
    )
    await assert.rejects(
      receiveRelease({
        body: Buffer.alloc(64 * 1024 + 1),
        signature,
        secret,
        storageRoot: storage,
        checkoutRoot: checkout,
      }),
      { code: 'snapshot_too_large' },
    )
    const bad = Buffer.from('{not-json')
    const badSig = signBody(bad)
    await assert.rejects(
      receiveRelease({ body: bad, signature: badSig, secret, storageRoot: storage, checkoutRoot: checkout }),
      { code: 'invalid_json' },
    )
  })
})

test('rejects wrong identity, entry shape, assets and checksums', async () => {
  const base = sampleEnvelope()
  for (const mutation of [
    (s) => { s.org_id = 'other' },
    (s) => { s.site_key = 'other' },
    (s) => { s.environment = 'preview' },
    (s) => { s.renderer_contract = 'worldcashbox@2' },
    (s) => { s.entries = [] },
    (s) => { s.entries.push(structuredClone(s.entries[0])) },
    (s) => { s.entries[0].content_type = 'page.other' },
    (s) => { s.entries[0].entry_key = 'route:/about' },
    (s) => { s.entries[0].schema_version = 2 },
    (s) => { s.assets = [{ id: 'x' }] },
    (s) => { s.extra = true },
    (s) => { s.release_number = 0 },
  ]) {
    const invalid = structuredClone(base)
    mutation(invalid)
    if (!Object.prototype.hasOwnProperty.call(invalid, 'extra') && invalid.entries?.[0]?.payload) {
      try {
        invalid.entries[0].payload_checksum = checksum(invalid.entries[0].payload)
        const { manifest_checksum: _m, ...unsigned } = invalid
        invalid.manifest_checksum = checksum(unsigned)
      } catch {
        // ignore
      }
    }
    assert.throws(() => validateReleaseEnvelope(invalid))
  }

  const checksumBad = structuredClone(base)
  checksumBad.entries[0].payload_checksum = `sha256:${'a'.repeat(64)}`
  assert.throws(() => validateReleaseEnvelope(checksumBad), { code: 'checksum_mismatch' })
  const manifestBad = structuredClone(base)
  manifestBad.manifest_checksum = `sha256:${'b'.repeat(64)}`
  assert.throws(() => validateReleaseEnvelope(manifestBad), { code: 'checksum_mismatch' })
})

test('crash-equivalent snapshot without pointer recovers on identical POST', async () => {
  await withStore(async (storage, checkout) => {
    const envelope = sampleEnvelope()
    const [body, signature] = signed(envelope)
    await receiveRelease({ body, signature, secret, storageRoot: storage, checkoutRoot: checkout })
    await rm(join(storage, 'active.json'), { force: true })
    const recovered = await receiveRelease({
      body,
      signature,
      secret,
      storageRoot: storage,
      checkoutRoot: checkout,
    })
    assert.equal(recovered.replay, true)
    const status = await getDeploymentStatus({ storageRoot: storage, checkoutRoot: checkout })
    assert.equal(status.release_id, envelope.release_id)
    assert.equal(status.manifest_checksum, envelope.manifest_checksum)
    assert.ok(status.observed_at)
  })
})

test('deployment absent, valid and corrupt pointer fail closed', async () => {
  await withStore(async (storage, checkout) => {
    const absent = await getDeploymentStatus({ storageRoot: storage, checkoutRoot: checkout })
    assert.deepEqual(absent, {
      release_id: null,
      manifest_checksum: null,
      observed_at: null,
    })

    const envelope = sampleEnvelope()
    const [body, signature] = signed(envelope)
    await receiveRelease({ body, signature, secret, storageRoot: storage, checkoutRoot: checkout })
    const ok = await getDeploymentStatus({ storageRoot: storage, checkoutRoot: checkout })
    assert.equal(ok.release_id, envelope.release_id)

    await writeFile(join(storage, 'active.json'), '{not-json', { mode: 0o600 })
    await assert.rejects(
      getDeploymentStatus({ storageRoot: storage, checkoutRoot: checkout }),
      { code: 'deployment_corrupt' },
    )
  })
})

test('POST does not overwrite corrupt active pointer', async () => {
  await withStore(async (storage, checkout) => {
    const first = sampleEnvelope({ release_number: 1 })
    const [body1, sig1] = signed(first)
    await receiveRelease({ body: body1, signature: sig1, secret, storageRoot: storage, checkoutRoot: checkout })

    const corrupt = '{not-json-pointer'
    await writeFile(join(storage, 'active.json'), corrupt, { mode: 0o600 })

    const second = sampleEnvelope({ release_number: 2 })
    const [body2, sig2] = signed(second)
    await assert.rejects(
      receiveRelease({ body: body2, signature: sig2, secret, storageRoot: storage, checkoutRoot: checkout }),
      (error) => error.code === 'deployment_corrupt' && error.status === 503,
    )

    const pointerRaw = await readFile(join(storage, 'active.json'), 'utf8')
    assert.equal(pointerRaw, corrupt)
  })
})

test('stale release_number cannot roll back active deployment', async () => {
  await withStore(async (storage, checkout) => {
    const newer = sampleEnvelope({ release_number: 2 })
    const older = sampleEnvelope({ release_number: 1 })
    const [body2, sig2] = signed(newer)
    const [body1, sig1] = signed(older)
    await receiveRelease({ body: body2, signature: sig2, secret, storageRoot: storage, checkoutRoot: checkout })
    await assert.rejects(
      receiveRelease({ body: body1, signature: sig1, secret, storageRoot: storage, checkoutRoot: checkout }),
      (error) => error.code === 'stale_release' && error.status === 409,
    )
    const status = await getDeploymentStatus({ storageRoot: storage, checkoutRoot: checkout })
    assert.equal(status.release_id, newer.release_id)
  })
})

test('same release_number with different id is release_number_conflict', async () => {
  await withStore(async (storage, checkout) => {
    const first = sampleEnvelope({ release_number: 1 })
    const rival = sampleEnvelope({ release_number: 1 })
    const [body1, sig1] = signed(first)
    const [body2, sig2] = signed(rival)
    await receiveRelease({ body: body1, signature: sig1, secret, storageRoot: storage, checkoutRoot: checkout })
    await assert.rejects(
      receiveRelease({ body: body2, signature: sig2, secret, storageRoot: storage, checkoutRoot: checkout }),
      (error) => error.code === 'release_number_conflict' && error.status === 409,
    )
    const status = await getDeploymentStatus({ storageRoot: storage, checkoutRoot: checkout })
    assert.equal(status.release_id, first.release_id)
  })
})

test('concurrent release_number 1 and 2 leave active at number 2', async () => {
  await withStore(async (storage, checkout) => {
    const one = sampleEnvelope({ release_number: 1 })
    const two = sampleEnvelope({ release_number: 2 })
    const [body1, sig1] = signed(one)
    const [body2, sig2] = signed(two)
    const outcomes = await Promise.allSettled([
      receiveRelease({ body: body1, signature: sig1, secret, storageRoot: storage, checkoutRoot: checkout }),
      receiveRelease({ body: body2, signature: sig2, secret, storageRoot: storage, checkoutRoot: checkout }),
    ])
    assert.ok(outcomes.some((item) => item.status === 'fulfilled'))
    const status = await getDeploymentStatus({ storageRoot: storage, checkoutRoot: checkout })
    assert.equal(status.release_id, two.release_id)
    assert.equal(status.manifest_checksum, two.manifest_checksum)
  })
})

test('lock timeout fail closed does not change active state', async () => {
  await withStore(async (storage, checkout) => {
    const first = sampleEnvelope({ release_number: 1 })
    const [body1, sig1] = signed(first)
    await receiveRelease({ body: body1, signature: sig1, secret, storageRoot: storage, checkoutRoot: checkout })

    await prepareStorageRoot(storage, checkout)
    const lock = await open(join(storage, '.activation.lock'), 'wx', 0o600)
    try {
      const next = sampleEnvelope({ release_number: 2 })
      const [body2, sig2] = signed(next)
      await assert.rejects(
        receiveRelease({
          body: body2,
          signature: sig2,
          secret,
          storageRoot: storage,
          checkoutRoot: checkout,
          lockTimeoutMs: 80,
          lockRetryMs: 20,
        }),
        (error) => error.code === 'activation_busy' && error.status === 503,
      )
      const status = await getDeploymentStatus({ storageRoot: storage, checkoutRoot: checkout })
      assert.equal(status.release_id, first.release_id)
    } finally {
      await lock.close()
      await unlink(join(storage, '.activation.lock')).catch(() => undefined)
    }
  })
})

test('rejects storage inside checkout and symlink-parent escape before writes', async () => {
  await withStore(async (_storage, checkout) => {
    const inside = join(checkout, 'cms-releases')
    assert.throws(() => assertSafeStorageRoot(inside, checkout))
    assert.throws(() => assertSafeStorageRoot('/var/www/worldcashbox/cms', checkout))
    assert.throws(() => assertSafeStorageRoot('relative/path', checkout))

    const outside = await mkdtemp(join(tmpdir(), 'wcb-release-out-'))
    try {
      const linkParent = join(outside, 'link-parent')
      await symlink(checkout, linkParent)
      const escaped = join(linkParent, 'cms-releases')
      await assert.rejects(
        prepareStorageRoot(escaped, checkout),
        (error) => error instanceof ReleaseConfigError,
      )
      const checkoutEntries = await readdir(checkout)
      assert.ok(!checkoutEntries.includes('cms-releases'))
    } finally {
      await rm(outside, { recursive: true, force: true })
    }
  })
})

test('matching preview and release secrets fail closed', async () => {
  await withStore(async (storage, checkout) => {
    assert.throws(
      () => requireReleaseConfig(secret, storage, checkout, secret),
      (error) => error instanceof ReleaseConfigError,
    )
    const [body, signature] = signed(sampleEnvelope())
    await assert.rejects(
      receiveRelease({
        body,
        signature,
        secret,
        storageRoot: storage,
        checkoutRoot: checkout,
        previewSecret: secret,
      }),
      (error) => error instanceof ReleaseConfigError,
    )
  })
})

test('concurrent identical POST converges; concurrent changed POST cannot overwrite', async () => {
  await withStore(async (storage, checkout) => {
    const envelope = sampleEnvelope()
    const [body, signature] = signed(envelope)
    const results = await Promise.all([
      receiveRelease({ body, signature, secret, storageRoot: storage, checkoutRoot: checkout }),
      receiveRelease({ body, signature, secret, storageRoot: storage, checkoutRoot: checkout }),
    ])
    assert.equal(results.length, 2)
    assert.equal(new Set(results.map((item) => item.release_id)).size, 1)
    const stored = await readFile(join(storage, 'releases', `${envelope.release_id}.json`))
    assert.ok(stored.equals(body))

    const modified = structuredClone(envelope)
    modified.entries[0].payload.hero.lead = 'Concurrent change'
    modified.entries[0].payload_checksum = checksum(modified.entries[0].payload)
    const { manifest_checksum: _old, ...unsigned } = modified
    modified.manifest_checksum = checksum(unsigned)
    const [changedBody, changedSignature] = signed(modified)
    const outcomes = await Promise.allSettled([
      receiveRelease({
        body: changedBody,
        signature: changedSignature,
        secret,
        storageRoot: storage,
        checkoutRoot: checkout,
      }),
      receiveRelease({
        body: changedBody,
        signature: changedSignature,
        secret,
        storageRoot: storage,
        checkoutRoot: checkout,
      }),
    ])
    assert.ok(outcomes.every((item) => item.status === 'rejected'))
    const still = await readFile(join(storage, 'releases', `${envelope.release_id}.json`))
    assert.ok(still.equals(body))
  })
})

test('missing snapshot for valid-looking pointer fails closed', async () => {
  await withStore(async (storage, checkout) => {
    const envelope = sampleEnvelope()
    const [body, signature] = signed(envelope)
    await receiveRelease({ body, signature, secret, storageRoot: storage, checkoutRoot: checkout })
    await rm(join(storage, 'releases', `${envelope.release_id}.json`))
    await assert.rejects(
      getDeploymentStatus({ storageRoot: storage, checkoutRoot: checkout }),
      { code: 'deployment_corrupt' },
    )
  })
})
