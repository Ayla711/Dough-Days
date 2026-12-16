import test from 'node:test'
import assert from 'node:assert/strict'
import { IcosahedronGeometry } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { floor } from '../src/loaf.ts'
import { baskets, form, measures, nest, loaves } from '../src/shape.ts'

const raw = new IcosahedronGeometry(1, 12)
raw.deleteAttribute('uv')
raw.deleteAttribute('normal')
const unit = mergeVertices(raw).getAttribute('position').array
const kinds = Object.keys(loaves)
const low = Math.fround(floor)

function extent(xyz) {
  const lo = [9, 9, 9],
    hi = [-9, -9, -9]
  for (let i = 0; i < xyz.length; i++) {
    assert.ok(Number.isFinite(xyz[i]), 'every point is somewhere')
    lo[i % 3] = Math.min(lo[i % 3], xyz[i])
    hi[i % 3] = Math.max(hi[i % 3], xyz[i])
  }
  return { lo, hi }
}

test('drawing a loaf tight gathers it in and stands it up', () => {
  for (const kind of kinds) {
    const slack = measures(kind, 0),
      tight = measures(kind, 1)
    assert.ok(tight[0] < slack[0] && tight[2] < slack[2] && tight[1] > slack[1])
    assert.deepEqual(measures(kind, 2), tight)
    assert.deepEqual(measures(kind, -1), slack)
  }
  assert.ok(measures('oval', 1)[0] / measures('oval', 1)[2] > 1.5, 'an oval is long')
  assert.ok(Math.abs(measures('round', 1)[0] / measures('round', 1)[2] - 1) < 0.05, 'a round is round')
})

test('a loaf stands on the table and keeps to its measures', () => {
  const out = new Float32Array(unit.length)
  for (const kind of kinds)
    for (const tight of [0, 0.5, 1]) {
      form(unit, out, kind, tight)
      const { lo, hi } = extent(out),
        [ax, high, az] = measures(kind, tight)
      assert.ok(lo[1] >= low, 'nothing is under the table')
      assert.ok(Math.abs(hi[1] - floor - high) < 0.12 * high, 'it is as tall as it should be')
      assert.ok(hi[0] < ax * 1.2 && hi[0] > ax * 0.9)
      assert.ok(hi[2] < az * 1.2 && hi[2] > az * 0.9)
    }
})

test('tight dough is smoother than slack dough', () => {
  const out = new Float32Array(unit.length)
  const rough = (tight) => {
    form(unit, out, 'round', tight)
    // How far the outline at the table strays from a circle.
    let least = 9,
      most = 0
    for (let i = 0; i < out.length; i += 3) {
      if (Math.abs(unit[i + 1]) > 0.05) continue
      const r = Math.hypot(out[i], out[i + 2])
      least = Math.min(least, r)
      most = Math.max(most, r)
    }
    return most / least
  }
  assert.ok(rough(0) > rough(1) + 0.05)
  assert.ok(rough(1) < 1.06)
})

test('the seam only marks the top of the dough', () => {
  const plain = new Float32Array(unit.length),
    seamed = new Float32Array(unit.length)
  for (const kind of kinds) {
    form(unit, plain, kind, 1)
    form(unit, seamed, kind, 1, 1)
    let moved = 0
    for (let i = 0; i < unit.length; i += 3) {
      const by = Math.abs(seamed[i + 1] - plain[i + 1])
      if (unit[i + 1] <= 0.25) assert.equal(by, 0)
      else moved = Math.max(moved, by)
      assert.equal(seamed[i], plain[i])
    }
    assert.ok(moved > 0.04 && moved < 0.15)
  }
})

test('the baskets are measured to the game', () => {
  const { round, oval } = baskets
  assert.ok(Math.abs(round.a - round.b) < 0.08, 'the round basket is round')
  assert.ok(oval.a > 1.6 * oval.b, 'the long one is long')
  for (const k of [round, oval]) {
    assert.ok(k.high > k.floor + 0.4 && k.high < 1.5)
    assert.ok(k.base[1] > k.rim[1], 'the rim is above the foot in the picture')
  }
})

test('dough in its basket stays inside it and swells as it proofs', () => {
  const out = new Float32Array(unit.length)
  for (const kind of kinds) {
    const k = baskets[kind]
    let before = 0
    for (const risen of [0, 0.5, 1])
      for (const tight of [0, 1]) {
        const fit = nest(unit, out, kind, tight, risen)
        const { lo, hi } = extent(out)
        assert.ok(lo[1] >= low + k.floor - 1e-4, 'it lies on the basket floor')
        for (let i = 0; i < out.length; i += 3) {
          // Below the rim the dough is inside the opening's outline.
          if (out[i + 1] > floor + k.high) continue
          const far = (Math.abs(out[i] / k.a) ** k.square + Math.abs(out[i + 2] / k.b) ** k.square) ** (1 / k.square)
          assert.ok(far < 1, `inside the wall (${kind}, ${far})`)
        }
        assert.ok(fit.reach < fit.wall, 'its shoulder stops short of the wall')
        assert.ok(fit.shoulder < hi[1])
        if (tight === 1) {
          assert.ok(hi[1] > before, 'it rises')
          before = hi[1]
        }
      }
    // Proofed, it domes to about the rim.
    assert.ok(before > floor + 0.9 * k.high && before < floor + 1.3 * k.high)
  }
})

test('tighter dough stands prouder in the basket', () => {
  const a = new Float32Array(unit.length),
    b = new Float32Array(unit.length)
  nest(unit, a, 'round', 0, 1)
  nest(unit, b, 'round', 1, 1)
  assert.ok(extent(b).hi[1] > extent(a).hi[1])
})
