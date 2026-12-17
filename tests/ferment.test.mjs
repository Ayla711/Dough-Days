import test from 'node:test'
import assert from 'node:assert/strict'
import { fermentation } from '../src/ferment.ts'
import { buildLoaf } from '../src/loaf.ts'
import { measure, log } from '../src/fold.ts'
import { form } from '../src/shape.ts'
import { intersectFilling } from '../src/interior.ts'

const { unit } = buildLoaf()
const strip = measure(new Float32Array([-2.6, 0.015, -2, 2.6, 0.19, 2]))
const rolled = new Float32Array(unit.length)
log(unit, rolled, strip)
const formXYZ = new Float32Array(unit.length)
const shape = { kind: 'round', tight: 0.9 }
form(unit, formXYZ, shape.kind, shape.tight)
const stages = [0, 0.14, 0.26, 0.42, 0.52, 0.79, 0.85, 1]
const pieces = Array.from({ length: 60 }, (_, i) => ({
  x: 2.35 * Math.sqrt(i / 60) * Math.cos(i * 2.4),
  z: 1.85 * Math.sqrt(i / 60) * Math.sin(i * 2.4),
  kind: i % 2 ? 'walnuts' : 'cranberries',
  size: 1,
  cut: i % 10,
  turn: 0.2,
}))
const make = (ps = pieces) => fermentation(strip, { pieces: ps, spread: null, strokes: [] }, unit)
const rise = (f, p) => f.rise(p, rolled, 1, [0.81, 0.72], [1.06, 1.11])
const positions = (f) => f.particles.map((p) => p.position.clone())
function run(frames) {
  const f = make()
  for (const t of frames) rise(f, t)
  f.shape(formXYZ)
  for (const t of frames) f.proof(t, shape)
  return f.finish(formXYZ, 0.16)
}

test('each inclusion moves during both rises and keeps its identity and size', () => {
  const f = make()
  rise(f, 0)
  const start = positions(f)
  rise(f, 1)
  const risen = positions(f)
  f.shape(formXYZ)
  f.proof(0, shape)
  const basket = positions(f)
  f.proof(1, shape)
  const proofed = positions(f)
  const bits = f.finish(formXYZ, 0.16)
  bits.forEach((b, i) => {
    assert.equal(b.piece, pieces[i])
    assert.equal(b.radius, f.particles[i].radius)
    assert.ok(start[i].distanceTo(risen[i]) > 0.001)
    assert.ok(basket[i].distanceTo(proofed[i]) > 0.001)
    assert.ok(b.y - b.radius >= 0.16)
  })
})

test('a denser same-sized inclusion settles farther in the same dough', () => {
  const ps = ['chips', 'walnuts'].map((kind) =>
    make([{ ...pieces[1], kind, size: 0.15 / (kind === 'chips' ? 0.155 : 0.23) }]),
  )
  for (const f of ps) rise(f, 1)
  assert.ok(ps[0].particles[0].position.y < ps[1].particles[0].position.y)
})

test('overlapping inclusions separate even if folded to the same point', () => {
  const f = make([pieces[1], { ...pieces[1] }])
  rise(f, 1)
  const [a, b] = f.particles
  assert.ok(a.position.distanceTo(b.position) >= a.radius + b.radius - 1e-6)
})

test('missed frames and proof replay do not accumulate extra settling', () => {
  const expected = run(stages)
  assert.deepEqual(run([0, 1]), expected)
  const f = make()
  rise(f, 1)
  f.shape(formXYZ)
  f.proof(1, shape)
  f.shape(formXYZ)
  f.proof(1, shape)
  assert.deepEqual(f.finish(formXYZ, 0.16), expected)
  const cut = { n: [1, 0], d: expected[0].x }
  const hits = intersectFilling(expected, cut)
  assert.ok(hits.some((h) => h.piece === pieces[0]))
  assert.deepEqual(intersectFilling(expected, cut), hits)
})

test('opposite sides of an angled cut reveal the same pieces at mirrored coordinates', () => {
  const bits = run([0, 1])
  const d = 0.6 * bits[3].x + 0.8 * bits[3].z
  const near = intersectFilling(bits, { n: [0.6, 0.8], d })
  const far = intersectFilling(bits, { n: [-0.6, -0.8], d: -d })
  assert.ok(near.some((hit) => hit.piece === pieces[3]))
  assert.deepEqual(near, far.map((hit) => ({ ...hit, x: -hit.x })))
})
