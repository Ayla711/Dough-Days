import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildLoaf } from '../src/loaf.ts'
import { plateSize, flat } from '../src/plate.ts'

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
