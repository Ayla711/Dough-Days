import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildLoaf } from '../src/loaf.ts'
import { seat } from '../src/plate.ts'

test('a baked loaf is seated a little, and meets the plate nearly at its widest', () => {
  const dough = buildLoaf()
  dough.shape(false)
  const { sink, foot, wide } = seat(dough.pos.array)
  assert.ok(sink > 0 && sink <= 0.24)
  assert.ok(foot <= wide && foot >= 0.9 * wide)
})

test('a muffin, narrow at the foot, is seated no further than the limit', () => {
  const dough = buildLoaf()
  dough.shape(true)
  const { sink, foot, wide } = seat(dough.pos.array)
  assert.equal(sink, 0.24)
  assert.ok(foot < wide)
})

test('dough that is already widest at its base is not lowered', () => {
  // A cone standing on its base
  const xyz = []
  for (let y = 0; y <= 1; y += 0.02)
    for (let a = 0; a < 6.28; a += 0.3) xyz.push((1 - y) * Math.cos(a), y, (1 - y) * Math.sin(a))
  assert.equal(seat(xyz).sink, 0)
})
