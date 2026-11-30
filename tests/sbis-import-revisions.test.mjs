import assert from 'node:assert/strict'
import test from 'node:test'
import { cmsListProducts, cmsBulkUpsertProducts } from '../lib/cms-catalog-sync.ts'

test('import sends the revision read for each existing product and null for new products', async () => {
  process.env.CMS_CATALOG_SYNC_URL = 'https://cms.invalid'
  process.env.CMS_SBIS_SYNC_SECRET = 'x'.repeat(32)
  const originalFetch = globalThis.fetch
  let sent
  globalThis.fetch = async (_url, init) => {
    if (init.method === 'GET') {
      return new Response(JSON.stringify([{ content_type: 'product', entry_key: 'product:a', current_revision: { id: 'revision-a', payload: { id: 'a', name: 'A', category: 'equipment' } } }]), { status: 200 })
    }
    sent = JSON.parse(init.body)
    return new Response(JSON.stringify({ created: 1, updated: 1, unchanged: 0, revision_ids: [] }), { status: 200 })
  }
  try {
    const products = await cmsListProducts()
    const revisions = new Map(products.map((product) => [product.id, product._cmsRevisionId]))
    await cmsBulkUpsertProducts([products[0], { id: 'b', name: 'B', category: 'equipment' }], { expectedRevisions: revisions })
    assert.equal(sent.items[0]._expected_revision_id, 'revision-a')
    assert.equal(sent.items[1]._expected_revision_id, null)
    assert.equal('_cmsRevisionId' in sent.items[0], false)
  } finally {
    globalThis.fetch = originalFetch
    delete process.env.CMS_CATALOG_SYNC_URL
    delete process.env.CMS_SBIS_SYNC_SECRET
  }
})
