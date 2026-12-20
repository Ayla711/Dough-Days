import test from 'node:test'
import assert from 'node:assert/strict'
import { cutAlong, outline, lay, room, fan, mostCuts, bins } from '../src/slice.ts'

test('a drag across the bake cuts along the drag, where the drag was', () => {
  const cut = cutAlong([-2, 0.4], [2, 0.4])
  assert.ok(cut)
  // The drag ran along x, so the knife's plane faces along z.
  assert.ok(Math.abs(cut.n[0]) < 1e-9)
  assert.equal(Math.abs(cut.n[1]), 1)
  assert.ok(Math.abs(Math.abs(cut.d) - 0.4) < 1e-9)
})

test('a short drag does not cut', () => {
  assert.equal(cutAlong([0, 0], [0.5, 0]), null)
})

test('later cuts keep alongside the first', () => {
  const first = cutAlong([-2, 0], [2, 0])
  // A slanting drag is straightened; it cuts where its middle was.
  const next = cutAlong([-2, 0.3], [2, 0.9], first)
  assert.deepEqual(next.n, first.n)
  assert.ok(Math.abs(next.d - first.n[1] * 0.6) < 1e-9)
  // Dragging the other way along gives the same cut, not a mirrored one.
  assert.deepEqual(cutAlong([2, 0.9], [-2, 0.3], first), next)
  // A drag across the first cut is not a slice.
  assert.equal(cutAlong([0.5, -2], [0.6, 2], first), null)
})

test('a cut keeps clear of the ends and of other cuts', () => {
  assert.equal(room([], 0.2, -1.5, 1.5), 0.2)
  // Too near the end: moved in.
  assert.ok(Math.abs(room([], 1.45, -1.5, 1.5) - 1.2) < 1e-9)
  // Too near another cut: moved off it, to the side the knife fell.
  assert.ok(Math.abs(room([0], 0.1, -1.5, 1.5) - 0.24) < 1e-9)
  assert.ok(Math.abs(room([0], -0.1, -1.5, 1.5) + 0.24) < 1e-9)
  // No room between two cuts already as close as cuts may be.
  assert.equal(room([0, 0.3], 0.15, -0.31, 0.61), null)
  // Five cuts fit a loaf easily.
  const at = []
  for (const d of [0, 0.5, -0.5, 1, -1]) at.push(room(at, d, -1.5, 1.5))
  assert.ok(at.every((d) => d !== null))
  assert.equal(mostCuts, 5)
})

test('leaning slices rest on each other and never pass through', () => {
  for (const [high, thick] of [
    [[1, 1, 1, 1], [0.3, 0.3, 0.3, 0.3]],
    [[1.1, 1, 0.8], [0.25, 0.6, 0.4]],
    [[0.7, 1.1], [0.5, 0.25]],
    [[1], [0.3]],
  ]) {
    const rows = fan(high, thick)
    assert.equal(rows.length, high.length)
    // The first leans its top on the standing face, across = 0.
    assert.ok(Math.abs(rows[0].base - high[0] * Math.sin(rows[0].lean)) < 1e-9)
    for (let i = 1; i < rows.length; i++) {
      const p = rows[i - 1],
        r = rows[i]
      assert.ok(r.lean >= p.lean)
      // Every point up the back of this slice is on or before the front
      // of the last one, wherever that one reaches as high.
      let touch = Infinity
      for (let k = 0; k <= 50; k++) {
        const l = (high[i] * k) / 50,
          x = r.base - l * Math.sin(r.lean),
          y = l * Math.cos(r.lean)
        // The last slice's front at this height.
        const m = (y - thick[i - 1] * Math.sin(p.lean)) / Math.cos(p.lean)
        if (m < 0 || m > high[i - 1]) continue
        const front = p.base + thick[i - 1] * Math.cos(p.lean) - m * Math.sin(p.lean)
        assert.ok(x >= front - 1e-9, 'slice ' + i + ' passes through the one before')
        touch = Math.min(touch, x - front)
      }
      // And it does rest on it, not hang before it.
      assert.ok(touch < 0.05)
    }
  }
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
  assert.deepEqual(Object.keys(spreads), ['jam', 'chocolate', 'sesame', 'lemon', 'peanut', 'pistachioCream', 'preserve', 'cheese'])
  for (const s of Object.values(spreads)) {
    assert.ok(s.name && /^#[0-9a-f]{6}$/.test(s.swatch))
    assert.ok(s.colour.every((k) => k >= 0 && k <= 1))
  }
})

test('every fruit has a name, a swatch, a size and some pieces', async () => {
  const { fruits, spreads } = await import('../src/topping.ts')
  assert.deepEqual(Object.keys(fruits), ['strawberry', 'blueberry', 'banana', 'fig', 'kiwi'])
  for (const [k, f] of Object.entries(fruits)) {
    assert.ok(f.name && /^#[0-9a-f]{6}$/.test(f.swatch))
    assert.ok(f.size > 0.1 && f.size < 0.8 && f.pieces >= 1)
    // Spreads and fruit share one row of swatches.
    assert.ok(!(k in spreads))
  }
})

test('every filling and garnish resolves to a photograph, including the shared spreads', async () => {
  const { existsSync } = await import('node:fs')
  const { spreads, fruits, garnishPhoto } = await import('../src/topping.ts')
  const { sprinkles } = await import('../src/fill.ts')
  const photo = path => new URL('../public/' + path, import.meta.url)
  for (const k of Object.keys({ ...spreads, ...sprinkles }))
    assert.ok(existsSync(photo('fill/' + k + '.webp')), k)
  for (const k of Object.keys({ ...spreads, ...fruits }))
    assert.ok(existsSync(photo(garnishPhoto(k))), k)
  for (const k of ['lemon', 'peanut', 'pistachioCream', 'preserve'])
    assert.equal(garnishPhoto(k), './fill/' + k + '.webp')
})
