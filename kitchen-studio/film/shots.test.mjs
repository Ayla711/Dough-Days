import test from 'node:test'
import assert from 'node:assert/strict'
import { shots, total, length, begins, frames, pose, stand, lead } from './shots.js'

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, a + ' is not ' + b)

test('fourteen shots fill 46.5 seconds with no gap', () => {
  assert.equal(shots.length, 14)
  assert.equal(total, 46.5)
  let at = 0
  for (const s of shots) {
    near(s.at, at)
    at += s.screen
  }
})

test('every shot after the first starts a lead-in early and runs a tail over', () => {
  assert.equal(begins(shots[0]), 0)
  near(length(shots[0]), 4.1)
  for (const s of shots.slice(1)) {
    near(begins(s), s.at - lead)
    near(length(s), s.screen + 1.2)
  }
  assert.equal(shots.reduce((n, s) => n + frames(s), 0), 1881)
})

test('a camera starts and ends where the shot says', () => {
  const b = shots.find(s => s.id === 's04')
  const a = pose(b, 0), z = pose(b, length(b))
  // View B: the scene's own camera position.
  near(a.eye[0], 0.5334, 2e-4); near(a.eye[1], -0.8638, 2e-4); near(a.eye[2], 1.3801, 2e-4)
  near(Math.hypot(z.eye[0] - z.target[0], z.eye[1] - z.target[1], z.eye[2] - z.target[2]), 0.80)
})

test('the film ends at rest on the game view: front on, 31 degrees down', () => {
  const s = shots[shots.length - 1]
  const z = pose(s, length(s)), y = pose(s, length(s) - 1)
  assert.deepEqual(z, y)
  assert.equal(z.persp, false)
  near(z.eye[0], 0)
  const down = Math.atan2(z.eye[2] - z.target[2], z.target[1] - z.eye[1]) * 180 / Math.PI
  near(down, 31, 1e-6)
  near(z.width, 0.79)
})

test('stand puts azimuth 0 straight in front and positive to the right', () => {
  assert.deepEqual(stand([0, 0, 0], 0, 0, 1).map(v => +v.toFixed(6)), [0, -1, 0])
  assert.ok(stand([0, 0, 0], 35, 24, 1)[0] > 0)
})
