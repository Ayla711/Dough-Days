import test from 'node:test'
import assert from 'node:assert/strict'
import { boardFrame, worktop, pinSpace, handleEnd } from '../src/worktop.ts'
import { arrangement } from '../src/plating.ts'
import { Quaternion, Vector3 } from 'three'

const screens = [
  [1930, 1140],
  [1440, 900],
  [1280, 720],
  [2200, 830],
  [860, 690],
  [650, 570],
  [390, 844],
  [844, 390],
]
// Conservative silhouettes in all 12 months, independent of the solver.
function check(x, y) {
  assert.ok(y >= 259, 'window edge ' + [x, y])
  assert.ok(!((x < 379 && y < 299) || (x < 328 && y < 357) || (x < 280 && y < 387)), 'bowl ' + [x, y])
  assert.ok(!((x > 1142 && y < 355) || (x > 1254 && y < 404) || (x > 1460 && y < 465)), 'spices ' + [x, y])
}
test('barrel and both handles stay clear at the rear and sides on every crop', () => {
  for (const [w, h] of screens) {
    const s = Math.min(w * (w <= 680 ? 0.153 : w <= 830 ? 0.14 : 0.109), h * 0.132)
    const room = worktop(w, h)
    const at = pinSpace(w, h, s, 0.608)
    for (let j = 0; j < 24; j++)
      for (const base of [0.15, 0.58, 1.6])
        for (const x of [-2.45, 0, 2.45]) {
          const ax = Math.cos((j * Math.PI) / 24),
            az = Math.sin((j * Math.PI) / 24)
          const p = at(x, -1.65, ax, az, base)
          for (let i = -40; i <= 40; i++) {
            const t = (handleEnd * i) / 40,
              radius = Math.abs(t) > 1.75 ? 0.22 : 0.386
            for (const side of [-1, 1]) {
              const X = p.x + t * ax + side * radius * az
              const y = (p.z + t * az) * 0.515 - (base + 0.386) * 0.857 - radius
              check(room.x + (X * s) / room.k, room.y(0.608) + (y * s) / room.k)
            }
          }
        }
  }
})

test('the projected board clears the props before and after laying out slices', () => {
  for (const [w, h] of screens)
    for (const [half, back, front] of [
      [2.9, -2.175, 2.175],
      [2.6, -3.42, 2.44],
      [3.5, -2.625, 2.625],
    ]) {
      const room = worktop(w, h)
      const { distance, scale, origin } = boardFrame(w, h, Math.min(0.18 * w, 0.177 * h), half, back, front)
      assert.ok(scale > 0)
      for (let i = 0; i <= 30; i++) {
        const z = back + ((front - back) * i) / 30
        const px = (scale * distance) / (distance - z / Math.hypot(1, 0.51))
        assert.ok(half * px < w / 2)
        for (const x of [-half, half])
          check(room.x + (x * px) / room.k, room.y(origin) + (z * 0.454 * px) / room.k)
      }
    }
})

function samplePlate() {
  const slots = [0, 1].map(() => ({ pivot: new Vector3(), half: 0.16 }))
  const points = []
  for (const x of [-1, 1])
    for (const y of [-0.16, 0.16]) for (const z of [-0.48, 0.48]) points.push(new Vector3(x, y, z))
  const poses = new Map(
    slots.map((_, i) => [i, { q: new Quaternion(), p: new Vector3(0, 0.16, i ? 0.73 : -0.73), size: 1 }]),
  )
  const tray = arrangement(poses, slots, [{ points }, { points }], 2.66)
  const corners = (i) => {
    const { p, q } = tray.layout().get(i)
    return points.map((v) => v.clone().applyQuaternion(q).add(p))
  }
  return { tray, corners }
}

test('move and rotate just one piece, stop at the rim, reset', () => {
  const { tray, corners } = samplePlate()
  const first = corners(0),
    second = corners(1)
  tray.move(1, { x: 7, z: 5, turn: 0.59 })
  for (const { x, z } of corners(1)) assert.ok(Math.hypot(x, z) < 2.66 * 0.9)
  assert.deepEqual(first, corners(0))
  assert.notDeepEqual(second, corners(1))
  tray.reset()
  assert.deepEqual(second, corners(1))
})

test('an overlapping slice leans on its neighbour and a full stack stays separated', () => {
  const { tray, corners } = samplePlate()
  tray.move(1, { x: 0.12, z: 0.29, turn: 0.22 })
  const up = new Vector3(0, 1, 0).applyQuaternion(tray.layout().get(1).q)
  assert.ok(up.y < 1 && up.y > 0.7)
  assert.ok(Math.abs(Math.min(...corners(1).map((v) => v.y))) < 0.005)
  const floor = Math.min(...corners(1).map((v) => v.dot(up)))
  assert.ok(Math.max(...corners(0).map((v) => v.dot(up))) <= floor + 0.001)
  tray.move(1, { x: 0, z: -0.73, turn: 0 })
  assert.ok(Math.min(...corners(1).map((v) => v.y)) >= 0.32)
})
