import test from 'node:test'
import assert from 'node:assert/strict'
import { availability } from '../lib/availability.ts'

test('stock and ordering policy agree with schema.org and CTA', () => {
  assert.equal(availability({stock: 0, inStock: true}).schema, 'https://schema.org/BackOrder')
  assert.equal(availability({stock: 0, sales: {leadTime: '3 дня'}}).label, 'Под заказ · 3 дня')
  assert.equal(availability({stock: 7}).label, 'В наличии')
  assert.equal(availability({stock: 7, sales: {showQuantity: true}}).label, 'В наличии · 7 шт.')
  assert.equal(availability({stock: 7, sales: {backorder: false}}).orderable, true)
  assert.equal(availability({inStock: false, sales: {backorder: false}}).orderable, false)
  assert.equal(availability({stock: 0, sales: {backorder: false}}).action, 'Уточнить поступление')
  assert.equal(availability({}).schema, 'https://schema.org/BackOrder')
  assert.equal(availability({}).orderable, true)
  assert.equal(availability({sales: {backorder: false}}).orderable, false)
  assert.equal(availability({sbisId: 'legacy', stockUpdatedAt: '2026-03-25', stock: 7,
    sales: {showQuantity: true, leadTime: '3 дня'}}).label, 'Под заказ · 3 дня')
  assert.equal(availability({category: 'services', stock: 0}).label, '')
  assert.equal(availability({status: 'discontinued', stock: 1}).orderable, false)
  assert.equal(availability({status: 'archive', stock: 0}).action, 'Подобрать аналог')
})
