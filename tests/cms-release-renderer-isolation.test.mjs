import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

async function read(path) {
  return readFile(join(root, path), 'utf8')
}

test('homepage and Hero do not import CMS release storage or receiver', async () => {
  const files = [
    'app/page.tsx',
    'components/Hero.tsx',
    'app/layout.tsx',
  ]
  for (const file of files) {
    const source = await read(file)
    assert.doesNotMatch(source, /cms-release/)
    assert.doesNotMatch(source, /CMS_RELEASE_STORAGE_ROOT/)
    assert.doesNotMatch(source, /active\.json/)
    assert.doesNotMatch(source, /getDeploymentStatus|receiveRelease|readActivePointer/)
  }
})

test('release receiver stays dark and never touches renderer or legacy content', async () => {
  const files = [
    'lib/cms-release/receiver.ts',
    'lib/cms-release/storage.ts',
    'lib/cms-release/validate.ts',
  ]
  const source = (await Promise.all(files.map(read))).join('\n')
  assert.doesNotMatch(source, /\bfetch\s*\(/)
  assert.doesNotMatch(source, /data[\\/](?:products|promotions)\.json/)
  assert.doesNotMatch(source, /data[\\/]articles/)
  assert.doesNotMatch(source, /app[\\/]page|components[\\/]Hero/)
})

test('vendored page.home@1 contract matches Sites provenance note', async () => {
  const schema = await read('contracts/cms-release/page_home_v1.json')
  const provenance = await read('contracts/cms-release/PROVENANCE.md')
  assert.match(schema, /page\.home@1/)
  assert.match(schema, /worldcashbox@1/)
  assert.match(provenance, /page_home_v1\.json/)
  assert.match(provenance, /Sites/)
})
