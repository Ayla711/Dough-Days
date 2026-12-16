import test from 'node:test'
import assert from 'node:assert/strict'
import { potSize, deep, inside } from '../src/pot.ts'

test('a pot is never bigger than the tray allows, nor tiny', () => {
  assert.equal(potSize(9, 1).r, 2.4)
  assert.equal(potSize(0.3, 0.3).r, 2)
})

test('dough that fits the pot is left at its size', () => {
  const { r, fit } = potSize(1.2, 0.9)
  assert.equal(fit, 1)
  assert.ok(1.2 < inside * r)
})

test('wide dough is drawn smaller so it clears the wall', () => {
  const { r, fit } = potSize(2.4, 0.8)
  assert.ok(fit < 1)
  assert.ok(2.4 * fit <= 0.64 * r + 1e-9)
})

test('tall dough is drawn smaller so it goes under the lid', () => {
  const { r, fit } = potSize(1.2, 3)
  assert.ok(fit < 1)
  assert.ok(3 * fit <= 1.3 * deep * r + 1e-9)
})
