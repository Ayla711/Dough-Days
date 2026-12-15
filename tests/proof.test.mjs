import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildLoaf } from '../src/loaf.ts'
import { bowlSurface, fitInBowl, reach, settle } from '../src/proof.ts'

const from = [0.81, 0.72],
  to = [1.06, 1.11]

// Every vertex, placed the way the Rise step places it, must sit inside the
// bowl: within the rim and above the inner surface.
function assertInside(xyz, k) {
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    const s = k * (from[0] + (to[0] - from[0]) * p),
      sy = k * (from[1] + (to[1] - from[1]) * p)
    const { cx, cz, lift } = settle(xyz, s, sy)
    assert.ok(Number.isFinite(lift), `too wide at p=${p}`)
    for (let i = 0; i < xyz.length; i += 3) {
      const r = s * Math.hypot(xyz[i] - cx, xyz[i + 2] - cz)
      const y = lift + sy * xyz[i + 1]
      assert.ok(r <= reach, `vertex ${i / 3} past the rim at p=${p}`)
      assert.ok(y >= bowlSurface(r), `vertex ${i / 3} through the bowl at p=${p}`)
    }
  }
}

test('bowl surface is flat in the middle and rises to the rim', () => {
  assert.equal(bowlSurface(0), 0.15)
  assert.equal(bowlSurface(1.1), 0.15)
  assert.ok(bowlSurface(1.6) > bowlSurface(1.4))
  assert.equal(bowlSurface(2), Infinity)
})

for (const muffin of [false, true]) {
  test(`${muffin ? 'muffin' : 'bread'} dough rises without poking through the bowl`, () => {
    const dough = buildLoaf()
    dough.shape(muffin)
    const xyz = dough.pos.array
    const k = fitInBowl(xyz, from, to)
    assert.ok(k > 0.5 && k <= 1)
    assertInside(xyz, k)
  })
}

test('a lopsided, stretched dough is pulled to the middle and shrunk to fit', () => {
  const dough = buildLoaf()
  const xyz = dough.pos.array
  for (let i = 0; i < xyz.length; i += 3) xyz[i] = xyz[i] * 1.6 + 0.7
  const k = fitInBowl(xyz, from, to)
  assert.ok(k < 1)
  assertInside(xyz, k)
  const { cx } = settle(xyz, 1, 1)
  assert.ok(Math.abs(cx - 0.7) < 0.1)
})
