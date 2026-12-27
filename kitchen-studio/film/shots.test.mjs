import test from 'node:test'
import assert from 'node:assert/strict'
import { film, shots, total, length, begins, frames, pose, stand, lead, seat, spread } from './shots.js'

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, a + ' is not ' + b)
// How many metres of the worktop a camera shows across the picture, with or without perspective.
const across = p => p.width || spread * Math.hypot(p.eye[0] - p.target[0], p.eye[1] - p.target[1], p.eye[2] - p.target[2])
const stage = [0, -0.102, 0.9]
// The two angles a camera stands at, read back from where it is.
const angles = p => {
  const [x, y, z] = [0, 1, 2].map(i => p.eye[i] - p.target[i])
  return [Math.atan2(x, -y) * 180 / Math.PI, Math.atan2(z, Math.hypot(x, y)) * 180 / Math.PI]
}

test('the film plays the shots whose stages exist, with no gap', () => {
  assert.deepEqual(shots.map(s => s.id), ['s01', 's02', 's06', 's09', 's10', 's11', 's12'])
  assert.deepEqual(film.filter(s => s.planned).map(s => s.stage), ['stretch', 'fill', 'roll', 'proof', 'score'])
  assert.equal(total, 18.5)
  let at = 0
  for (const s of shots) {
    near(s.at, at)
    at += s.screen
  }
})

test('every shot after the first starts a lead-in early and runs a tail over', () => {
  assert.equal(begins(shots[0]), 0)
  near(length(shots[0]), 5.6)
  for (const s of shots.slice(1)) {
    near(begins(s), s.at - lead)
    near(length(s), s.screen + 1.2)
  }
  assert.equal(shots.reduce((n, s) => n + frames(s), 0), 789)
})

test('every camera after the opening stands on the game\'s line of sight', () => {
  for (const s of shots.slice(1)) {
    for (const t of [0, length(s) / 2, length(s)]) {
      const [az, el] = angles(pose(s, t))
      near(az, 0, 1e-9)
      near(el, 31, 1e-9)
    }
  }
  const [az, el] = angles(pose(shots[0], length(shots[0])))
  near(az, 0, 1e-9)
  near(el, 31, 1e-9)
})

test('two shots under a dissolve show the same width, and the camera only moves in during the bake', () => {
  for (let i = 1; i < shots.length; i++) {
    const a = shots[i - 1], b = shots[i]
    for (const t of [0, lead / 2, lead]) near(across(pose(a, begins(b) - begins(a) + t)), across(pose(b, t)), 1e-9)
  }
  const beats = shots.filter(s => s.beat)
  let last = Infinity
  for (const s of beats) {
    for (let t = lead; t <= lead + s.screen; t += 0.25) {
      const d = across(pose(s, t))
      assert.ok(d <= last + 1e-12)
      last = d
    }
  }
})

test('the bake step looks at the pot and the others at the stage', () => {
  for (const s of shots.filter(s => s.beat)) {
    assert.deepEqual(pose(s, 1).target, s.id === 's09' ? [-1.824, 0.147, 1.0] : stage)
  }
})

test('the film ends at rest on the game\'s own picture', () => {
  const s = shots[shots.length - 1]
  const z = pose(s, length(s)), y = pose(s, length(s) - 1)
  assert.deepEqual(z, y)
  // No perspective, 0.816 m across, straight in front, 31 degrees down.
  near(z.width, 0.816)
  assert.deepEqual(angles(z).map(v => +v.toFixed(9)), [0, 31])
  // The stage centre is 57.4% of the way down a 16:9 picture.
  const up = [0, Math.sin(31 * Math.PI / 180), Math.cos(31 * Math.PI / 180)]
  const rise = [0, 1, 2].reduce((n, i) => n + (stage[i] - z.target[i]) * up[i], 0)
  near(0.5 - rise / (z.width * 9 / 16), 0.574, 1e-9)
  near(z.target[0], 0)
})

test('stand puts azimuth 0 straight in front and positive to the right', () => {
  assert.deepEqual(stand([0, 0, 0], 0, 0, 1).map(v => +v.toFixed(6)), [0, -1, 0])
  assert.ok(stand([0, 0, 0], 35, 24, 1)[0] > 0)
})
