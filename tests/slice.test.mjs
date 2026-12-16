import test from 'node:test'
import assert from 'node:assert/strict'
import { cutAlong, outline, lay, bins } from '../src/slice.ts'

test('a drag across the bake cuts along the drag, through the middle', () => {
  const cut = cutAlong([-2, 0.4], [2, 0.4], [0.1, 0])
  assert.ok(cut)
  // The drag ran along x, so the knife's plane faces along z.
  assert.ok(Math.abs(cut.n[0]) < 1e-9)
  assert.equal(Math.abs(cut.n[1]), 1)
  // It passes through the middle, not where the drag was.
  assert.ok(Math.abs(cut.n[0] * 0.1 + cut.n[1] * 0 - cut.d) < 1e-9)
})

test('a short drag, or one that misses the bake, does not cut', () => {
  assert.equal(cutAlong([0, 0], [0.5, 0], [0, 0]), null)
  assert.equal(cutAlong([-2, 3], [2, 3], [0, 0]), null)
})

// A square pyramid: base corners at y 0, tip at y 1 over the middle.
const pyramid = {
  xyz: [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1, 0, 1, 0],
  index: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 0, 2, 1, 0, 3, 2],
}

test('the outline of a cut face follows the top of the dough', () => {
  // Cut a little off the tip, so the plane crosses the sloping sides.
  const o = outline(pyramid.xyz, pyramid.index, { n: [1, 0], d: 0.25 })
  assert.equal(o.tops.length, bins)
  assert.ok(Math.abs(o.half - 1) < 1e-6)
  assert.ok(Math.abs(o.mid) < 1e-6)
  // Highest in the middle, down at the table at both ends.
  const top = Math.max(...o.tops)
  assert.ok(Math.abs(top - 0.75) < 0.05, 'top ' + top)
  assert.ok(o.tops[0] < 0.05 && o.tops[bins - 1] < 0.05)
  assert.ok(o.tops.every((y) => y >= 0))
  // How far the dough reaches on each side of the knife.
  assert.ok(Math.abs(o.deep[0] - 0.75) < 1e-6)
  assert.ok(Math.abs(o.deep[1] - 1.25) < 1e-6)
})

test('both halves are laid with their cut faces toward the camera', () => {
  for (const n of [[1, 0], [0, 1], [Math.SQRT1_2, -Math.SQRT1_2]]) {
    const cut = { n, d: 0.2 }
    for (const keep of [1, -1]) {
      const to = lay(cut, keep, 1.14, 1.6, 0.1)
      // Where the face looks once the half is turned: out of the half.
      const out = Math.atan2(-keep * n[0], -keep * n[1]) + to.turn
      assert.ok(Math.abs(Math.sin(out - to.aim)) < 1e-9)
      assert.ok(Math.cos(out) > 0.9, 'faces the camera')
    }
    // The first half stands in front of the second.
    assert.ok(lay(cut, 1, 1, 1.6, 0).face[1] > lay(cut, -1, 1, 1.6, 0).face[1])
  }
})

test('a half can be stood somewhere else, still facing the camera', () => {
  const cut = { n: [0.6, 0.8], d: -0.1 }
  const to = lay(cut, 1, 1.14, 1.5, 0.2, [0.07, -0.1, -0.2])
  assert.equal(to.aim, 0.07)
  assert.ok(Math.abs(to.face[0] - -0.1 * 1.5 * 1.14) < 1e-9)
  assert.ok(Math.abs(to.face[1] - -0.2 * 1.5 * 1.14) < 1e-9)
  const out = Math.atan2(-cut.n[0], -cut.n[1]) + to.turn
  assert.ok(Math.abs(Math.sin(out - to.aim)) < 1e-9)
})

test('every spread has a name, a swatch and a colour within range', async () => {
  const { spreads } = await import('../src/topping.ts')
  assert.deepEqual(Object.keys(spreads), ['jam', 'chocolate', 'sesame', 'cheese'])
  for (const s of Object.values(spreads)) {
    assert.ok(s.name && /^#[0-9a-f]{6}$/.test(s.swatch))
    assert.ok(s.colour.every((k) => k >= 0 && k <= 1))
  }
})
