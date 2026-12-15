import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Gesture, turn } from '../src/gesture.ts'

// Builds a synthetic 21-point MediaPipe hand in normalised image space.
// fingers: which of index, middle, ring, pinky are extended.
// thumb: 'out' (spread), 'tucked' (across the palm) or 'pinch' (touching the index tip).
function hand({ fingers = [false, false, false, false], thumb = 'tucked', gap = 0.004 } = {}) {
  const p = (x, y) => ({ x, y, z: 0 })
  const h = new Array(21)
  h[0] = p(0.5, 0.8)
  ;[5, 9, 13, 17].forEach((m, f) => {
    const x = 0.44 + f * 0.04
    h[m] = p(x, 0.6)
    h[m + 1] = p(x, 0.5)
    h[m + 2] = p(x, 0.45)
    h[m + 3] = fingers[f] ? p(x, 0.38) : p(x, 0.66)
  })
  h[1] = p(0.46, 0.75)
  h[2] = p(0.42, 0.7)
  h[3] = p(0.38, 0.66)
  h[4] =
    thumb === 'out'
      ? p(0.32, 0.62)
      : thumb === 'pinch'
        ? p(h[8].x + gap, h[8].y + gap)
        : p(0.47, 0.64)
  return h
}
const open = () => hand({ fingers: [true, true, true, true], thumb: 'out' })
const fist = () => hand()
const point = () => hand({ fingers: [true, false, false, false] })
const pinch = (gap) => hand({ fingers: [true, false, false, false], thumb: 'pinch', gap })
// Moves every landmark away from (or towards) the wrist, as when a hand nears the camera.
const grow = (h, k) =>
  h.map((q) => ({ x: h[0].x + (q.x - h[0].x) * k, y: h[0].y + (q.y - h[0].y) * k, z: 0 }))

function settle(g, h, frames = 3) {
  let out
  for (let i = 0; i < frames; i++) out = g.read(h)
  return out
}

test('starts at rest with no tool', () => {
  const g = new Gesture()
  assert.equal(g.current, 'rest')
})

test('recognises each pose and maps it to a sculpting tool', () => {
  assert.deepEqual(
    [fist(), point(), pinch(), open()].map((h) => {
      const r = settle(new Gesture(), h)
      return [r.pose, r.tool]
    }),
    [
      ['fist', 'knead'],
      ['point', 'poke'],
      ['pinch', 'pull'],
      ['open', undefined],
    ],
  )
})

test('a pose must hold for two frames before it switches', () => {
  const g = new Gesture()
  assert.equal(g.read(fist()).pose, 'rest')
  assert.equal(g.read(fist()).pose, 'fist')
  // A single stray frame of another pose does not flip the state.
  assert.equal(g.read(point()).pose, 'fist')
  assert.equal(g.read(fist()).pose, 'fist')
  assert.equal(g.read(point()).pose, 'fist')
  assert.equal(g.read(point()).pose, 'point')
})

test('pinch uses a looser release threshold than entry threshold', () => {
  // A gap that sits between the entry (0.31) and release (0.48) ratios.
  const loose = pinch(0.04)
  assert.notEqual(settle(new Gesture(), loose).pose, 'pinch')
  const g = new Gesture()
  assert.equal(settle(g, pinch()).pose, 'pinch')
  assert.equal(settle(g, loose).pose, 'pinch')
  // Fully opening the fingers apart releases it.
  assert.equal(settle(g, point()).pose, 'point')
})

test('pinch cursor sits between thumb and index tips', () => {
  const h = pinch()
  const r = settle(new Gesture(), h)
  assert.ok(Math.abs(r.x - (h[4].x + h[8].x) / 2) < 1e-9)
  assert.ok(Math.abs(r.y - (h[4].y + h[8].y) / 2) < 1e-9)
})

test('pushing an open hand towards the camera flattens, with hysteresis', () => {
  const g = new Gesture()
  assert.equal(settle(g, open()).tool, undefined)
  assert.equal(settle(g, grow(open(), 1.1)).tool, undefined)
  assert.equal(settle(g, grow(open(), 1.25)).tool, 'flatten')
  // Easing back slightly stays flattening; pulling back further stops.
  assert.equal(settle(g, grow(open(), 1.12)).tool, 'flatten')
  assert.equal(settle(g, grow(open(), 1.02)).tool, undefined)
})

test('the push baseline follows the hand when it moves further away', () => {
  const g = new Gesture()
  settle(g, open())
  settle(g, grow(open(), 0.8))
  // 0.8 * 1.25 = 1.0, which is the original size but well past the new baseline.
  assert.equal(settle(g, open()).tool, 'flatten')
})

test('turn wraps across the ±π boundary', () => {
  const d = turn(Math.PI - 0.05, -Math.PI + 0.05)
  assert.ok(Math.abs(d - 0.1) < 1e-9, `expected +0.1, got ${d}`)
  const back = turn(-Math.PI + 0.05, Math.PI - 0.05)
  assert.ok(Math.abs(back + 0.1) < 1e-9, `expected -0.1, got ${back}`)
})

test('turn clamps large jumps to ±0.24 radians per frame', () => {
  assert.equal(turn(0, 1), 0.24)
  assert.equal(turn(0, -1), -0.24)
  assert.equal(turn(0.3, 0.4).toFixed(6), (0.1).toFixed(6))
})
