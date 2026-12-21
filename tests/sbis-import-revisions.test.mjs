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

test('duplicate keys across batches are excluded before any write, archive skips are reported', async () => {
  process.env.CMS_CATALOG_SYNC_URL = 'https://cms.invalid'
  process.env.CMS_SBIS_SYNC_SECRET = 'x'.repeat(32)
  const originalFetch = globalThis.fetch
  const sent = []
  globalThis.fetch = async (_, init) => {
    sent.push(...JSON.parse(init.body).items.map(p => p.id))
    return Response.json({ skipped: [{id: 'b', reason: 'archived'}] })
  }
  try {
    const result = await cmsBulkUpsertProducts(['a','b','a'].map(id => ({id, name: id})), {batchSize: 1})
    assert.deepEqual(sent, ['b'])
    assert.deepEqual(result.skipped.map(item => item.reason), ['duplicate','archived'])
    globalThis.fetch = async () => Response.json({
      error: {code: 'revision_conflict', details: {products: [{id: 'abc-7'}]}}
    }, {status: 409})
    await assert.rejects(cmsBulkUpsertProducts([{id: 'abc-7'}]), /abc-7/)
  } finally {
    globalThis.fetch = originalFetch
    delete process.env.CMS_CATALOG_SYNC_URL
    delete process.env.CMS_SBIS_SYNC_SECRET
  }
})
