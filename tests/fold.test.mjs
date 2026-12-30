import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLoaf, floor } from '../src/loaf.ts'
import {
  unfolded,
  due,
  measure,
  carry,
  foldAll,
  log,
  showing,
  stackHeight,
  rollRadius,
  gap,
} from '../src/fold.ts'

// A plain slab for a sheet: 4.8 wide, 3 deep, 0.2 thick.
const m = { x0: -2.4, x1: 2.4, z0: -1.5, z1: 1.5, xa: -0.8, xb: 0.8, thick: 0.2 }
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`)

test('measure finds the sheet and its two fold lines', () => {
  const xyz = new Float32Array([-2.4, floor, -1.5, 2.4, floor + 0.2, 1.5, 0, floor + 0.1, 0])
  const s = measure(xyz)
  near(s.x0, -2.4, 1e-5)
  near(s.z1, 1.5, 1e-5)
  near(s.xa, -0.8, 1e-5)
  near(s.xb, 0.8, 1e-5)
  near(s.thick, 0.2, 1e-5)
})

test('nothing folded, nothing moves; the moves come due in order', () => {
  const f = unfolded()
  assert.deepEqual(carry(m, f, -2, floor + 0.1, 0.4), [-2, floor + 0.1, 0.4])
  assert.equal(due(f), 'left')
  f.left = 1
  assert.equal(due(f), 'right')
  f.right = f.press = 1
  assert.equal(due(f), 'roll')
  f.roll = 1
  assert.equal(due(f), undefined)
})

test('the left third folds over and lies face down on the middle', () => {
  const f = { ...unfolded(), left: 1 }
  // A point on the top face comes to rest just over the middle's top face.
  const [x, y] = carry(m, f, -2.2, floor + 0.2, 0)
  assert.ok(x > m.xa && x < m.xb)
  near(y, floor + 0.2 + gap)
  // Its underside is now the top of two layers.
  near(carry(m, f, -2.2, floor, 0)[1], floor + 0.4 + gap)
  // The middle and the right third stay put.
  assert.deepEqual(carry(m, f, 0.3, floor + 0.2, 1), [0.3, floor + 0.2, 1])
  assert.deepEqual(carry(m, f, 2, floor + 0.2, 1), [2, floor + 0.2, 1])
  // Half way, the flap stands up.
  const [hx, hy] = carry(m, { ...unfolded(), left: 0.5 }, -2.2, floor + 0.1, 0)
  assert.ok(hy > floor + 1 && Math.abs(hx - m.xa) < 0.3)
})

test('the right third folds over the left: three layers, then pressed lower', () => {
  const f = { ...unfolded(), left: 1, right: 1 }
  const [x, y] = carry(m, f, 2.2, floor, 0)
  assert.ok(x > m.xa && x < m.xb)
  near(y, floor + stackHeight(m))
  near(stackHeight(m), 0.6 + 2 * gap)
  // Its top face lies just over the left third's back.
  near(carry(m, f, 2.2, floor + 0.2, 0)[1], carry(m, f, -2.2, floor, 0)[1] + gap)
  f.press = 1
  near(carry(m, f, 2.2, floor, 0)[1], floor + stackHeight(m, 1))
  assert.ok(stackHeight(m, 1) < stackHeight(m))
})

test('rolled up, the strip is a roll in the middle of the table with its seam down', () => {
  const f = { left: 1, right: 1, press: 1, roll: 1 },
    t = stackHeight(m, 1),
    r = rollRadius(m.z1 - m.z0, t)
  for (const z of [-1.5, -1, -0.3, 0.4, 1.1, 1.49])
    for (const y of [floor, floor + 0.1, floor + 0.2])
      for (const x of [-2.2, 0, 2.2]) {
        const p = carry(m, f, x, y, z)
        assert.ok(Math.hypot(p[2], p[1] - floor - r) <= r + 1e-6, 'inside the roll')
        assert.ok(p[1] >= floor - 1e-6)
      }
  // The last of the strip to be wound on is at the bottom: the seam.
  const tail = carry(m, f, 0, floor, 1.499)
  assert.ok(tail[1] < floor + 0.02 && Math.abs(tail[2]) < 0.05)
  // Part way, what isn't rolled yet still lies flat.
  const half = { ...f, roll: 0.5 },
    lying = carry(m, half, 0, floor, 1.2)
  near(lying[1], floor)
  assert.ok(carry(m, half, 0, floor, -1.4)[1] > floor + 0.05)
})

test('the whole dough folds without going through the table', () => {
  const d = buildLoaf(),
    flat = d.pos.array.slice()
  // Squash the ball into a rough sheet.
  for (let i = 0; i < flat.length; i += 3) {
    flat[i] *= 1.6
    flat[i + 1] = floor + (flat[i + 1] - floor) * 0.08
    flat[i + 2] *= 1.1
  }
  const s = measure(flat),
    out = new Float32Array(flat.length)
  for (const f of [
    { left: 0.4, right: 0, press: 0, roll: 0 },
    { left: 1, right: 0.7, press: 0, roll: 0 },
    { left: 1, right: 1, press: 1, roll: 0.6 },
    { left: 1, right: 1, press: 1, roll: 1 },
  ]) {
    foldAll(flat, out, s, f)
    for (let i = 0; i < out.length; i += 3) {
      assert.ok(Number.isFinite(out[i]) && Number.isFinite(out[i + 2]))
      assert.ok(out[i + 1] >= Math.fround(floor) - 1e-6)
    }
  }
  // The finished log sits on the table, about as big as the roll.
  log(d.unit, out, s)
  let top = 0,
    wide = 0
  for (let i = 0; i < out.length; i += 3) {
    assert.ok(out[i + 1] >= Math.fround(floor) - 1e-6)
    top = Math.max(top, out[i + 1])
    wide = Math.max(wide, Math.abs(out[i] - (s.xa + s.xb) / 2))
  }
  const r = rollRadius(s.z1 - s.z0, stackHeight(s, 1))
  assert.ok(top > floor + r * 1.5 && top < floor + r * 2.01)
  assert.ok(wide > (s.xb - s.xa) / 2)
  // It lies on the table along all of its length: no part of it hangs in
  // the air, the ends neither.
  const lowest = new Array(10).fill(Infinity)
  for (let i = 0; i < out.length; i += 3) {
    const k = Math.min(9, Math.floor((0.5 + (out[i] - (s.xa + s.xb) / 2) / (2 * wide)) * 10))
    lowest[k] = Math.min(lowest[k], out[i + 1])
  }
  for (const low of lowest) assert.ok(low < floor + r * 0.03, `a part of the roll is ${low - floor} above the table`)
})

test('sprinkles go out of sight as their part of the sheet turns over or is covered', () => {
  const f = unfolded()
  assert.equal(showing(m, f, -2), 1)
  assert.equal(showing(m, { ...f, left: 0.5 }, -2), 0)
  assert.equal(showing(m, { ...f, left: 0.5 }, 0), 1)
  assert.equal(showing(m, { ...f, left: 1 }, 0), 0)
  assert.equal(showing(m, { ...f, left: 1 }, 2), 1)
  assert.equal(showing(m, { ...f, left: 1, right: 0.6 }, 2), 0)
})

test('the first turn of the roll is tight, and no layer passes through its middle', () => {
  const f = { left: 1, right: 1, press: 1, roll: 1 },
    high = stackHeight(m, 1),
    outer = rollRadius(m.z1 - m.z0, high)
  // The roll's middle ends up over the middle of the table.
  let least = 9
  for (let z = m.z0; z <= m.z1; z += 0.05)
    for (const y of [floor, floor + 0.1, floor + 0.2])
      for (const x of [-2, 0, 2]) {
        const p = carry(m, f, x, y, z),
          from = Math.hypot(p[2], p[1] - floor - outer)
        assert.ok(from <= outer + 0.03, `${from} is outside the roll`)
        assert.ok(p[1] >= floor - 1e-6)
        least = Math.min(least, from)
      }
  // The hole down the middle is small: the far edge is tucked in tight.
  assert.ok(least < high * 0.3, `the roll is hollow: ${least}`)
})

test('both outer bends stay round across the sheet and keep a closed skin', async () => {
  const { creaseMesh } = await import('../src/crease.ts')
  const d = buildLoaf(), flat = d.pos.array.slice()
  for (let i = 0; i < flat.length; i += 3) {
    flat[i] *= 1.6
    flat[i + 1] = floor + (flat[i + 1] - floor) * 0.09
    flat[i + 2] *= 1.1
  }
  const m = measure(flat), mesh = creaseMesh(d.geo, flat, m)
  const index = mesh.geometry.index.array
  assert.deepEqual(mesh.flat.subarray(0, flat.length), flat)
  const out = new Float32Array(mesh.flat.length)
  foldAll(mesh.flat, out, m, { left: 1, right: 1, press: 0, roll: 0 })
  const edges = new Map()
  for (let i = 0; i < index.length; i++) {
    const a = index[i], b = index[i % 3 === 2 ? i - 2 : i + 1]
    const key = Math.min(a,b) * out.length + Math.max(a,b)
    edges.set(key, (edges.get(key) ?? 0) + 1)
  }
  for (const n of edges.values()) assert.equal(n, 2)
  // Sample the actual interpolated silhouette between mesh vertices.
  for (let row = -20; row <= 20; row++) {
    const z = row * 0.04
    let left = Infinity, right = -Infinity
    for (let i = 0; i < index.length; i++) {
      const a = 3 * index[i], b = 3 * index[i % 3 === 2 ? i - 2 : i + 1]
      if (out[a + 2] > z || out[b + 2] <= z) continue
      const t = (z - out[a + 2]) / (out[b + 2] - out[a + 2])
      const x = out[a] + t * (out[b] - out[a])
      left = Math.min(left, x)
      right = Math.max(right, x)
    }
    near(left, m.xa - m.thick - gap / 2, 0.003)
    near(right, m.xb + m.thick * 1.5 + gap, 0.003)
  }
})

test('undoing the tuck and leaving Fold restore the right mesh and dough state', async () => {
  const { sculpt } = await import('../src/sculpt.ts')
  const { folding } = await import('../src/folding.ts')
  const d = buildLoaf(), clay = sculpt(d, null)
  const flat = clay.rest.slice()
  for (let i = 0; i < flat.length; i += 3) {
    flat[i] *= 1.5
    flat[i + 1] = floor + (flat[i + 1] - floor) * 0.1
  }
  clay.restore(flat)
  const folder = folding(d, clay, null, () => {})
  folder.show(true)
  folder.start()
  const pressed = { left: 1, right: 1, press: 1, roll: 0, log: false }
  const saved = flat.slice()
  foldAll(flat, saved, folder.strip, pressed)
  clay.restore(saved)
  folder.set(pressed)
  const mesh = d.loaf.geometry
  assert.notEqual(mesh, d.geo)
  const before = mesh.attributes.position.array.slice()
  assert.ok(before.length > saved.length)
  assert.deepEqual(before.subarray(0, saved.length), saved)
  folder.set({ ...pressed, roll: 1 })
  folder.frame(0.5)
  assert.equal(folder.now.log, true)
  assert.equal(d.loaf.geometry, d.geo)
  clay.restore(saved)
  folder.set(pressed)
  assert.deepEqual(d.loaf.geometry.attributes.position.array, before)
  folder.show(false)
  assert.equal(d.loaf.geometry, d.geo)
  assert.deepEqual(clay.rest, saved)
})
