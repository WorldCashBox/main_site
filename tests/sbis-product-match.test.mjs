import assert from 'node:assert/strict'
import test from 'node:test'
import { findCmsSbisProductMatch } from '../lib/sbis-product-match.ts'

test('uses the nomenclature code when the internal id collides with another code', () => {
  const products = [
    { id: '4085', sbisId: '4085' },
    { id: 'x7016281', sbisId: 'X7016281' },
  ]
  assert.deepEqual(findCmsSbisProductMatch(products, { id: 4085, code: 'X7016281' }, 'x7016281'), {
    kind: 'match', item: products[1],
  })
})

test('refuses duplicate codes and conflicting generated keys', () => {
  const products = [
    { id: '4085', sbisId: '4085' },
    { id: 'x7016281', sbisId: 'X7016281' },
  ]
  assert.equal(findCmsSbisProductMatch([...products, { id: 'other', sbisId: 'X7016281' }], { id: 4085, code: 'X7016281' }, 'x7016281').kind, 'ambiguous')
  assert.equal(findCmsSbisProductMatch(products, { id: 4085, code: 'X7016281' }, '4085').kind, 'ambiguous')
})
