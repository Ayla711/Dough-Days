import test from 'node:test'
import assert from 'node:assert/strict'
import { film, shots, total, length, begins, frames, pose, stand, lead, line, seat, lens } from './shots.js'

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, a + ' is not ' + b)
const far = p => Math.hypot(p.eye[0] - p.target[0], p.eye[1] - p.target[1], p.eye[2] - p.target[2])
// The two angles a camera stands at, read back from where it is.
const angles = p => {
  const [x, y, z] = [0, 1, 2].map(i => p.eye[i] - p.target[i])
  return [Math.atan2(x, -y) * 180 / Math.PI, Math.atan2(z, Math.hypot(x, y)) * 180 / Math.PI]
}

test('the film plays the shots whose stages exist, with no gap', () => {
  assert.deepEqual(shots.map(s => s.stage), ['fresh', 'fresh', 'knead', 'press', 'rolling', 'sheet', 'fold', 'roll', 'rise',
    'round', 'oval', 'round', 'slice', 'serve', 'fresh'])
  assert.deepEqual(film.filter(s => s.planned).map(s => s.stage), ['fill', 'proof', 'score'])
  assert.equal(film.length, 18)
  assert.equal(total, 30)
  let at = 0
  for (const s of shots) {
    near(s.at, at)
    at += s.screen
  }
})

test('every shot after the first starts a lead-in early and runs a tail over', () => {
  assert.equal(begins(shots[0]), 0)
  near(length(shots[0]), 5.1)
  for (const s of shots.slice(1)) {
    near(begins(s), s.at - lead)
    near(length(s), s.screen + 1.2)
  }
  assert.equal(shots.reduce((n, s) => n + frames(s), 0), 1422)
})

test('every camera but the plate\'s stands on one line of sight', () => {
  for (const s of shots.slice(1).filter(s => s.stage !== 'serve')) {
    for (const t of [0, length(s) / 2, length(s)]) {
      const [az, el] = angles(pose(s, t))
      near(az, line.az, 1e-9)
      near(el, line.el, 1e-9)
    }
  }
  const [az, el] = angles(pose(shots[0], length(shots[0])))
  near(az, line.az, 1e-9)
  near(el, line.el, 1e-9)
})

test('the plate is seen from the angles of the kitchen\'s view C', () => {
  const s = shots.find(s => s.stage === 'serve')
  for (const t of [0, length(s)]) assert.deepEqual(angles(pose(s, t)).map(v => +v.toFixed(9)), [41, 34])
  // It stands still under both of its dissolves.
  assert.deepEqual(pose(s, 0), pose(s, lead))
  assert.deepEqual(pose(s, length(s)), pose(s, length(s) - 1.2))
})

test('two shots on the stage stand at the same distance under a dissolve, and the camera only moves in during the bake', () => {
  for (let i = 1; i < shots.length; i++) {
    const a = shots[i - 1], b = shots[i]
    if (a.stage === 'serve' || b.stage === 'serve') continue
    for (const t of [0, lead / 2, lead]) near(far(pose(a, begins(b) - begins(a) + t)), far(pose(b, t)), 1e-9)
  }
  const beats = shots.filter(s => s.beat)
  let last = Infinity
  for (const s of beats) {
    for (let t = lead; t <= lead + s.screen; t += 0.25) {
      const d = far(pose(s, t))
      assert.ok(d <= last + 1e-12)
      last = d
    }
  }
})

test('the bake step looks at the pot and the others at the stage', () => {
  for (const s of shots.filter(s => s.beat)) {
    assert.deepEqual(pose(s, 1).target, s.name === 'Bake' ? [-1.824, 0.147, 1.0] : line.target)
  }
})

test('the film ends at rest on the view the game opens on', () => {
  const s = shots[shots.length - 1]
  const z = pose(s, length(s)), y = pose(s, length(s) - 1)
  assert.deepEqual(z, y)
  // The kitchen's view B: 1.018 m from a point 6.6 cm above the stage centre, 35 degrees round, 24 up, lens 30.
  near(far(z), 1.018)
  assert.deepEqual(z.target, [0, -0.102, 0.966])
  assert.deepEqual(angles(z).map(v => +v.toFixed(9)), [35, 24])
  assert.deepEqual(z.eye, stand(seat.target, seat.az, seat.el, seat.dist))
  assert.equal(lens, 30)
})

test('stand puts azimuth 0 straight in front and positive to the right', () => {
  assert.deepEqual(stand([0, 0, 0], 0, 0, 1).map(v => +v.toFixed(6)), [0, -1, 0])
  assert.ok(stand([0, 0, 0], 35, 24, 1)[0] > 0)
})
