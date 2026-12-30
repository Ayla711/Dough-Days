import test from 'node:test'
import assert from 'node:assert/strict'
import { pinSpace, pinRoom, handleEnd } from '../src/worktop.ts'
import { pin } from '../src/sheet.ts'
import { metre, served, tableBack, tableFront, tableHalf } from '../src/room.ts'
const mm = 0.001 / metre
import { arrangement, stylePlate } from '../src/plating.ts'
import { Quaternion, Vector3 } from 'three'

test('barrel and both handles stay on the worktop and clear of what stands at the back', () => {
  const at = pinSpace()
  for (let j = 0; j < 24; j++)
    // Places all over the worktop and off it, a few centimetres apart.
    for (const [x, z] of [[-9, -8], [-2.45, -1.65], [0, -6.5], [2.45, 1.65], [9, -3], [0, 9], [3, -1.9]].map((p) => p.map((v) => (v * served) / metre))) {
      const ax = Math.cos((j * Math.PI) / 24),
        az = Math.sin((j * Math.PI) / 24)
      const p = at(x, z, ax, az)
      for (let i = -40; i <= 40; i++) {
        const t = (handleEnd * i) / 40,
          radius = Math.abs(t) > pin.half ? 0.55 * pin.radius : pin.radius
        for (const side of [-1, 1]) {
          const X = p.x + t * ax + side * radius * az,
            Z = p.z + t * az - side * radius * ax
          const where = 'at ' + [X, Z]
          // Only a handle may reach past the front edge.
          const front = tableFront + (Math.abs(t) > pin.half ? handleEnd - pin.half + 6 * mm : 0)
          assert.ok(X > -tableHalf && Z > -tableBack + 17 * mm && Z < front, 'off the worktop ' + where)
          // The flowers and their cloth, the cup and the jars.
          assert.ok(!(Z < pinRoom.shelf - 4 * mm && (X < pinRoom.from - 4 * mm || X > pinRoom.to + 4 * mm)), 'on the props ' + where)
          assert.ok(!(Z < pinRoom.cloth - 4 * mm && X < pinRoom.hem - 4 * mm), 'on the cloth ' + where)
        }
      }
    }
})

test('the pin fits where the kitchen keeps it and where the dough is rolled', () => {
  const at = pinSpace()
  // Where the scene lays it, and round the sheet of dough.
  for (const [x, z, angle] of [[0.244 / metre, -0.154 / metre, 0.84], [0, 0, 0], [2.45, 1.65, 1.2], [0, -1.65, 0], [-2.45, 0.5, 2.4]]) {
    const p = at(x, z, Math.cos(angle), Math.sin(angle), 0)
    assert.ok(Math.abs(p.x - x) < 1e-9 && Math.abs(p.z - z) < 1e-9)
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

test('arrangement presets preserve the pieces and reset their manual poses', () => {
  const { tray, corners } = samplePlate()
  const home = corners(0)
  for (const style of ['staggered', 'fan', 'neat']) {
    stylePlate(tray, style, 2.66)
    assert.equal(tray.layout().size, 2)
    if (style === 'neat') assert.deepEqual(corners(0), home)
    else assert.notDeepEqual(corners(0), home)
    for (const i of [0, 1]) for (const v of corners(i)) {
      assert.ok(v.y >= -.001)
      assert.ok(Math.hypot(v.x, v.z) < 2.66)
    }
  }
})
