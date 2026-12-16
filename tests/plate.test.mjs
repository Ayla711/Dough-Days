import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildLoaf } from '../src/loaf.ts'
import { plateSize, seat, flat } from '../src/plate.ts'

for (const muffin of [false, true]) {
  test(`a baked ${muffin ? 'muffin' : 'loaf'} fits in the plate's flat well`, () => {
    const dough = buildLoaf()
    dough.shape(muffin)
    const xyz = dough.pos.array,
      s = 1.14
    const r = plateSize(xyz, s)
    for (let i = 0; i < xyz.length; i += 3)
      if (s * xyz[i + 1] <= 0.16)
        assert.ok(s * Math.hypot(xyz[i], xyz[i + 2]) < flat * r)
  })
}

test('a wide, flattened dough gets a bigger plate', () => {
  const dough = buildLoaf()
  const xyz = dough.pos.array
  const usual = plateSize(xyz, 1.14)
  for (let i = 0; i < xyz.length; i += 3) {
    xyz[i] *= 1.5
    xyz[i + 2] *= 1.5
  }
  assert.ok(plateSize(xyz, 1.14) > usual)
})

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
