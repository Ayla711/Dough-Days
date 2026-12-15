import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildLoaf } from '../src/loaf.ts'
import { bowlSurface, fitInBowl, reach, settle, tent } from '../src/proof.ts'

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

// A flat cloth grid like the real one (91 x 91 over 4.65 units), and its
// height at any point by bilinear interpolation of the lifted vertices.
const side = 91,
  span = 4.65
function flatCloth(y) {
  const xyz = new Float32Array(side * side * 3)
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++)
      xyz.set([(i / (side - 1) - 0.5) * span, y, (j / (side - 1) - 0.5) * span], (j * side + i) * 3)
  return xyz
}
function clothAt(out, x, z) {
  const fx = (x / span + 0.5) * (side - 1),
    fz = (z / span + 0.5) * (side - 1)
  const i = Math.min(side - 2, Math.floor(fx)),
    j = Math.min(side - 2, Math.floor(fz)),
    u = fx - i,
    v = fz - j
  const h = (a, b) => out[((j + b) * side + i + a) * 3 + 1]
  return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v
}

for (const [name, bend] of [
  ['bread', (xyz) => xyz],
  ['muffin', (xyz) => xyz],
  ['lopsided', (xyz) => {
    // A tall pulled peak off to one side.
    for (let i = 0; i < xyz.length; i += 3) {
      const d = Math.hypot(xyz[i] - 0.5, xyz[i + 2] - 0.3)
      if (xyz[i + 1] > 0.3) xyz[i + 1] += 1.2 * Math.exp(-d * d * 6)
    }
    return xyz
  }],
]) {
  test(`the cloth drapes over ${name} dough without it poking through`, () => {
    const dough = buildLoaf()
    dough.shape(name === 'muffin')
    const xyz = bend(dough.pos.array.slice())
    const base = flatCloth(0.4)
    const out = tent(base, xyz, new Float32Array(base.length))
    for (let i = 0; i < xyz.length; i += 3) {
      if (Math.abs(xyz[i]) > 2.2 || Math.abs(xyz[i + 2]) > 2.2) continue
      assert.ok(clothAt(out, xyz[i], xyz[i + 2]) > xyz[i + 1], `vertex ${i / 3} pokes through`)
    }
  })
}

test('the cloth keeps its own shape where there is no dough under it', () => {
  const base = flatCloth(1.5)
  const out = tent(base, new Float32Array([0, 0.5, 0]), new Float32Array(base.length))
  assert.deepEqual(out, base)
})
