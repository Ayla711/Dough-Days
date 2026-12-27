import test from 'node:test'
import assert from 'node:assert/strict'
import { plateFrame, boardFrame, boardSlope, boardThickness, worktop, pinSpace, pinRoom, handleEnd } from '../src/worktop.ts'
import { tableBack, tableFront, tableHalf } from '../src/room.ts'
import { boardGeometry, boardHeightScale } from '../src/board.ts'
import { boardBounds } from '../src/serving.ts'
import { arrangement, stylePlate } from '../src/plating.ts'
import { Quaternion, Vector3 } from 'three'

const screens = [
  [1930, 1140],
  [2048, 1191],
  [320, 568],
  [568, 320],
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
  assert.ok(!((x < 320 && y < 284) || (x < 285 && y < 340) || (x < 224 && y < 366)), 'bowl ' + [x, y])
  assert.ok(!((x > 1475 && y < 355) || (x > 1510 && y < 404) || (x > 1560 && y < 414)), 'spices ' + [x, y])
}
test('barrel and both handles stay on the worktop and clear of what stands at the back', () => {
  const at = pinSpace()
  for (let j = 0; j < 24; j++)
    for (const [x, z] of [[-9, -8], [-2.45, -1.65], [0, -6.5], [2.45, 1.65], [9, -3], [0, 9], [3, -1.9]]) {
      const ax = Math.cos((j * Math.PI) / 24),
        az = Math.sin((j * Math.PI) / 24)
      const p = at(x, z, ax, az)
      for (let i = -40; i <= 40; i++) {
        const t = (handleEnd * i) / 40,
          radius = Math.abs(t) > 1.75 ? 0.22 : 0.386
        for (const side of [-1, 1]) {
          const X = p.x + t * ax + side * radius * az,
            Z = p.z + t * az - side * radius * ax
          const where = 'at ' + [X, Z]
          // Only a handle may reach past the front edge.
          const front = tableFront + (Math.abs(t) > 1.86 ? 0.7 : 0)
          assert.ok(X > -tableHalf && Z > -tableBack + 0.3 && Z < front, 'off the worktop ' + where)
          // The flowers and their cloth, the cup and the jars.
          assert.ok(!(Z < pinRoom.shelf - 0.05 && (X < pinRoom.from - 0.05 || X > pinRoom.to + 0.05)), 'on the props ' + where)
          assert.ok(!(Z < pinRoom.cloth - 0.05 && X < pinRoom.hem - 0.05), 'on the cloth ' + where)
        }
      }
    }
})

test('the pin fits where the kitchen keeps it and where the dough is rolled', () => {
  const at = pinSpace()
  for (const [x, z, angle] of [[3, -1.9, 0.84], [0, 0, 0], [2.45, 1.65, 1.2], [0, -1.65, 0], [-2.45, 0.5, 2.4]]) {
    const p = at(x, z, Math.cos(angle), Math.sin(angle), 0)
    assert.ok(Math.abs(p.x - x) < 1e-9 && Math.abs(p.z - z) < 1e-9)
  }
})

test('the projected board clears the props with round and long loaves', () => {
  for (const [w, h] of screens)
    for (const {half, back, front} of [boardBounds(1.8, 1.14), boardBounds(2.8, 1.18)]) {
      const room = worktop(w, h)
      const { distance, scale, origin } = boardFrame(w, h, half, back, front)
      assert.ok(scale > 0 && Number.isFinite(distance))
      for (let i = 0; i <= 30; i++) {
        const z = back + ((front - back) * i) / 30
        const px = (scale * distance) / (distance - z / Math.hypot(1, boardSlope))
        assert.ok(half * px < w / 2)
        for (const x of [-half, half])
          check(room.x + (x * px) / room.k, room.y(origin) + (z * boardSlope / Math.hypot(1, boardSlope) * px) / room.k)
      }
    }
})

test('a laid-out loaf fills the work area without touching the linen or the dock', () => {
  const width = 2048, height = 1191
  const room = worktop(width, height)
  const { half, back, front } = boardBounds(1.8, 1.14)
  const { distance, origin, scale } = boardFrame(width, height, half, back, front)
  const zoom = z => scale / (1 - z / (distance * Math.hypot(1, boardSlope)))
  const near = zoom(front), far = zoom(back)
  assert.ok(2 * half * near > 0.58 * width && 2 * half * near < 0.73 * width)
  assert.ok(far / near > 0.78 && far / near < 0.84)
  const edge = (front * boardSlope + boardThickness) / Math.hypot(1, boardSlope) * zoom(front - boardThickness * boardSlope)
  assert.ok(origin * height + edge < height - 120)
  assert.ok(room.y(origin) + edge / room.k < 810)
  assert.ok(room.x + half * near / room.k < 1380)
})

test('the routed board is a closed solid with a flat top and the thickness used by the camera', () => {
  const geometry = boardGeometry()
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox
  assert.equal(max.y, 0)
  assert.ok(Math.abs(min.y * boardHeightScale + boardThickness) < 1e-6)
  const index = geometry.index.array
  const edges = new Map()
  for (let i = 0; i < index.length; i++) {
    const a = index[i], b = index[i % 3 === 2 ? i - 2 : i + 1]
    const side = a + '/' + b
    assert.ok(!edges.has(side))
    edges.set(side, b + '/' + a)
  }
  for (const reverse of edges.values()) assert.ok(edges.has(reverse))
  geometry.dispose()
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

test('serving views keep the ceramic rim on the worktop', () => {
  for (const [w, h] of screens) {
    const room = worktop(w, h)
    const { scale, origin, distance } = plateFrame(w, h)
    const c = 1 / Math.hypot(.72, 1)
    for (let i = 0; i < 120; i++) {
      const x = 2.66 * Math.cos(i * Math.PI / 60)
      const z = 2.66 * Math.sin(i * Math.PI / 60)
      const k = scale * distance / (distance - (z + .72 * .18) * c)
      const dy = k * (z * .72 - .18) * c
      check(room.x + x * k / room.k, room.y(origin) + dy / room.k)
      assert.ok(Math.abs(x * k) < w / 2)
      assert.ok(origin * h + dy < h - (h <= 540 ? 62 : 90))
    }
  }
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
