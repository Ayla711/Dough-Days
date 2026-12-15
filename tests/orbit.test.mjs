import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { orbit, pose, home, limits } from '../src/orbit.ts'

test('the resting view matches the original camera', () => {
  const p = pose(0, 0)
  assert.ok(p.distanceTo(home) < 1e-9)
})

test('turning keeps the camera the same distance from the dough', () => {
  for (const [yaw, pitch] of [[0.8, 0], [-1.1, 0.4], [0.3, -0.3]])
    assert.ok(Math.abs(pose(yaw, pitch).length() - home.length()) < 1e-9)
})

test('dragging right spins the view, dragging down looks from above', () => {
  const look = orbit()
  look.drag(100, 0)
  assert.ok(look.goal.yaw < 0)
  look.drag(0, 50)
  assert.ok(look.goal.pitch > 0)
  assert.ok(pose(0, look.goal.pitch).y > home.y)
})

test('the view stays within its limits', () => {
  const look = orbit()
  look.drag(1e5, -1e5)
  assert.equal(look.goal.yaw, -limits.yaw)
  assert.equal(look.goal.pitch, -limits.down)
  look.drag(-1e6, 1e6)
  assert.equal(look.goal.yaw, limits.yaw)
  assert.equal(look.goal.pitch, limits.up)
  // Never under the counter and never straight down.
  const p = pose(limits.yaw, -limits.down)
  assert.ok(p.y > 0)
})

test('the view eases to the goal, then reset brings it home', () => {
  const look = orbit()
  look.drag(200, 80)
  let frames = 0
  while (look.step(1 / 60)) frames++
  assert.ok(frames > 3 && frames < 120)
  assert.deepEqual(look.now, look.goal)
  look.reset()
  while (look.step(1 / 60));
  assert.deepEqual(look.now, { yaw: 0, pitch: 0 })
  const camera = new T.OrthographicCamera()
  look.place(camera)
  assert.ok(camera.position.distanceTo(home) < 1e-6)
  // The camera still looks at the dough at the origin.
  const dir = new T.Vector3()
  camera.getWorldDirection(dir)
  assert.ok(dir.angleTo(camera.position.clone().negate()) < 1e-6)
})
