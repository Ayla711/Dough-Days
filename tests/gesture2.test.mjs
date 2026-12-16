import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Gesture2, facing, label, palm, tune } from '../src/gesture2.ts'

// A synthetic 21-point hand in the mirrored camera picture, as in gesture.test.mjs:
// a right hand held up with its palm to the camera.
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
  h.side = 'right'
  return h
}
const open = () => hand({ fingers: [true, true, true, true], thumb: 'out' })
const fist = () => hand()
const point = () => hand({ fingers: [true, false, false, false] })
const pinch = (gap) => hand({ fingers: [true, false, false, false], thumb: 'pinch', gap })
const keep = (h, to) => Object.assign(to, { side: h.side })
// The picture is 4:3 and z is in x's units: turn the hand in true proportions.
const wide = 4 / 3
function turned(h, spin) {
  const o = h[0]
  return keep(
    h,
    h.map((q) => {
      const [x, y, z] = spin((q.x - o.x) * wide, q.y - o.y, (q.z - o.z) * wide)
      return { x: o.x + x / wide, y: o.y + y, z: o.z + z / wide }
    }),
  )
}
// Tips the fingers toward the camera, so the palm turns to face down.
const tilt = (h, deg) => {
  const c = Math.cos((deg * Math.PI) / 180),
    s = Math.sin((deg * Math.PI) / 180)
  return turned(h, (x, y, z) => [x, y * c - z * s, y * s + z * c])
}
// Turns the hand about its upright axis, toward edge-on.
const yaw = (h, deg) => {
  const c = Math.cos((deg * Math.PI) / 180),
    s = Math.sin((deg * Math.PI) / 180)
  return turned(h, (x, y, z) => [x * c + z * s, y, -x * s + z * c])
}
const shift = (h, dy) => keep(h, h.map((q) => ({ ...q, y: q.y + dy })))
// A hand nearer the camera: larger about the middle of its palm.
const near = (h, k) =>
  keep(
    h,
    h.map((q) => ({
      x: 0.5 + (q.x - 0.5) * k,
      y: 0.7 + (q.y - 0.7) * k,
      z: q.z * k,
    })),
  )

// Plays a hand at 30 frames a second; `at(ms)` gives the hand for a frame.
function play(g, at, ms, from = 0) {
  const out = []
  for (let t = from; t <= from + ms; t += 33) out.push(g.read(at(t - from), t))
  return out
}
const hold = (g, h, ms = 400, from = 0) => play(g, () => h, ms, from).at(-1)
// The palm of the synthetic hand: its size is what drops are measured in.
const size = hold(new Gesture2(), open()).size

test('reads each pose of a hand held still', () => {
  assert.deepEqual(
    [open(), fist(), point(), pinch()].map((h) => hold(new Gesture2(), h).pose),
    ['open', 'fist', 'point', 'pinch'],
  )
})

test('reads real hands as the tracker gives them', () => {
  // Landmarks of MediaPipe's own test photos, run through the game's model.
  const real = JSON.parse(fs.readFileSync(new URL('./hands.json', import.meta.url)))
  const read = (name) => {
    const { side, aspect, points } = real[name]
    const k = aspect / wide
    const h = points.map(([x, y, z]) => ({ x: (1 - x) * k, y, z: z * k }))
    h.side = side
    return hold(new Gesture2(), h)
  }
  assert.equal(read('open').pose, 'open')
  assert.equal(read('fist').pose, 'fist')
  assert.equal(read('point').pose, 'point')
  // Two fingers up is none of the poses.
  assert.equal(read('two').pose, 'rest')
  // The open hand's back is to the camera, the others show their palms.
  assert.equal(facing(read('open')), 'away')
  assert.equal(facing(read('fist')), 'camera')
  assert.equal(facing(read('point')), 'camera')
})

test('a pose must be seen for 120 ms before the hand takes it', () => {
  const g = new Gesture2()
  hold(g, fist())
  // 99 ms of pointing is not enough.
  assert.deepEqual(
    play(g, point, 99, 500).map((r) => r.pose),
    ['fist', 'fist', 'fist', 'fist'],
  )
  assert.equal(g.read(point(), 632).pose, 'point')
  // One stray frame of another pose does not flip it, nor restart the count.
  const h = new Gesture2()
  hold(h, fist())
  h.read(point(), 500)
  h.read(fist(), 533)
  assert.equal(h.read(point(), 566).pose, 'fist')
  assert.equal(h.read(point(), 660).pose, 'fist')
  assert.equal(h.read(point(), 700).pose, 'point')
})

test('a pinch lets go later than it takes hold', () => {
  const loose = pinch(0.04)
  assert.notEqual(hold(new Gesture2(), loose).pose, 'pinch')
  const g = new Gesture2()
  assert.equal(hold(g, pinch()).pose, 'pinch')
  assert.equal(hold(g, loose, 400, 500).pose, 'pinch')
  assert.equal(hold(g, point(), 400, 1000).pose, 'point')
  assert.equal(hold(new Gesture2(), pinch()).touching, true)
})

test('an open hand turned palm down is flat, edge-on is a blade', () => {
  assert.equal(hold(new Gesture2(), tilt(open(), 20)).pose, 'open')
  const g = new Gesture2()
  const flat = hold(g, tilt(open(), 50))
  assert.equal(flat.pose, 'flat')
  assert.equal(facing(flat), 'down')
  // Tipping part of the way back keeps it; facing the camera again lets go.
  assert.equal(hold(g, tilt(open(), 30), 400, 500).pose, 'flat')
  assert.equal(hold(g, tilt(open(), 10), 400, 1000).pose, 'open')
  assert.equal(facing(hold(new Gesture2(), tilt(open(), -50))), 'up')
  assert.equal(hold(new Gesture2(), yaw(open(), 55)).pose, 'blade')
})

test('the palm normal comes out of the palm of either hand', () => {
  const right = open()
  assert.ok(palm(right).z < -0.99)
  // The same picture is the back of a left hand.
  const left = keep({ side: 'left' }, [...right])
  assert.ok(palm(left).z > 0.99)
  // Without a side the reading does not claim to know.
  const bare = [...right]
  assert.equal(facing(hold(new Gesture2(), bare)), undefined)
})

test('a hand that drifts down slowly only hovers', () => {
  for (const h of [open(), tilt(open(), 50), point(), fist()]) {
    const g = new Gesture2()
    hold(g, h)
    // Half a hand size a second.
    const frames = play(g, (t) => shift(h, (t / 1000) * 0.5 * size), 1500, 500)
    assert.ok(frames.every((r) => !r.touching && !r.plunged && r.drop === 0 && r.dip === 0))
    const last = frames.at(-1)
    assert.ok(Math.abs(last.aim.y - last.y) < 1e-9, 'the cursor follows the hand')
    assert.equal(last.height, 1)
  }
})

test('a flat hand pushed down presses as far as it goes, and lets go when it lifts', () => {
  const g = new Gesture2()
  const flat = tilt(open(), 50)
  const before = hold(g, flat)
  // Down 0.8 of a hand size in 0.4 s, held, then back up.
  const path = (t) =>
    shift(flat, (t < 400 ? t / 400 : t < 800 ? 1 : Math.max(0, 1 - (t - 800) / 400)) * 0.8 * size)
  const frames = play(g, path, 1400, 500)
  const down = frames.filter((r) => r.touching)
  assert.ok(down.length > 10)
  // The aim stays where the push began; the drop follows the hand.
  for (const r of down) assert.ok(Math.abs(r.aim.y - before.y) < 0.03 * size)
  const deepest = Math.max(...down.map((r) => r.drop))
  assert.ok(Math.abs(deepest - 0.8) < 0.05, `deepest drop ${deepest}`)
  assert.equal(label(down[5]), 'Press')
  assert.equal(down[5].height, 0)
  // Lifted again, it hovers.
  const up = frames.at(-1)
  assert.equal(up.touching, false)
  assert.equal(up.plunged, false)
  assert.ok(Math.abs(up.aim.y - up.y) < 1e-9)
})

test('an open hand held up to the camera hovers however fast it moves', () => {
  const g = new Gesture2()
  hold(g, open())
  const frames = play(g, (t) => shift(open(), Math.min(1, t / 300) * 0.8 * size), 900, 500)
  assert.ok(frames.every((r) => !r.touching && !r.plunged && r.dip === 0))
  assert.ok(Math.abs(frames.at(-1).aim.y - frames.at(-1).y) < 1e-9)
})

test('pushing an open hand toward the camera does nothing', () => {
  for (const h of [open(), tilt(open(), 50)]) {
    const g = new Gesture2()
    hold(g, h)
    const frames = play(g, (t) => near(h, 1 + Math.min(1, t / 300) * 0.4), 900, 500)
    assert.ok(frames.every((r) => !r.touching && r.dip === 0))
  }
})

test('a quick tap down is one dip; a long sweep is not', () => {
  const g = new Gesture2()
  const h = point()
  const before = hold(g, h)
  // Down 0.35 of a hand size in 120 ms, then still.
  const tap = play(g, (t) => shift(h, Math.min(1, t / 120) * 0.35 * size), 600, 500)
  const dips = tap.filter((r) => r.dip > 0)
  assert.equal(dips.length, 1)
  assert.ok(Math.abs(dips[0].dip - 0.35) < 0.04, `dip ${dips[0].dip}`)
  // The pit goes where the finger pointed before it came down.
  assert.ok(Math.abs(dips[0].aim.y - before.y) < 0.03 * size)
  assert.equal(label(dips[0]), 'Poke')
  // Up again and down again is a second tap.
  hold(g, h, 400, 1200)
  const again = play(g, (t) => shift(h, Math.min(1, t / 120) * 0.35 * size), 600, 1700)
  assert.equal(again.filter((r) => r.dip > 0).length, 1)
  // Moving the cursor a long way down fast is not a tap.
  const s = new Gesture2()
  hold(s, h)
  const sweep = play(s, (t) => shift(h, Math.min(1, t / 500) * 1.6 * size), 1000, 500)
  assert.equal(sweep.filter((r) => r.dip > 0).length, 0)
})

test('a hand out of sight keeps its state for 300 ms, then lets go', () => {
  const g = new Gesture2()
  const last = hold(g, pinch())
  const gone = g.read(undefined, 500)
  assert.equal(gone.lost, true)
  assert.equal(gone.pose, 'pinch')
  assert.equal(gone.touching, true)
  assert.equal(gone.x, last.x)
  assert.equal(g.read(undefined, 396 + tune.hold).lost, true)
  // Back in time: it carries on as the same pinch at once.
  const back = g.read(pinch(), 600)
  assert.equal(back.pose, 'pinch')
  assert.equal(back.lost, false)
  // Gone for longer: nothing, and the next hand starts afresh.
  assert.equal(g.read(undefined, 950), undefined)
  assert.equal(g.read(pinch(), 1000).pose, 'rest')
})

test('names what it sees', () => {
  assert.equal(label(hold(new Gesture2(), open())), 'Hover')
  assert.equal(label(hold(new Gesture2(), tilt(open(), 50))), 'Palm down')
  assert.equal(label(hold(new Gesture2(), fist())), 'Fist')
  assert.equal(label(hold(new Gesture2(), point())), 'Point')
  const g = new Gesture2()
  hold(g, pinch())
  const lifted = hold(g, shift(pinch(), -0.3 * size), 400, 500)
  assert.equal(label(lifted), 'Pinch & lift')
  assert.ok(Math.abs(lifted.rise - 0.3) < 0.02)
})
