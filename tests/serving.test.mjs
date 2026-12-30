import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { serving, table } from '../src/serving.ts'

const up = new Vector3(0, 1, 0)
const front = new Vector3(0, 0, 1)
const bottom = 0.16,
  top = 1.7
const along = [-1.57, 1.72]
const shapes = [
  [-1.6, 0.25, 1.8],
  [-1.9, -1.4, 1.2, 1.6],
  [-1.5, -1.1, -0.77, 0.18, 1.6],
  [-1.7, -1, -0.6, 0.4, 0.65, 1.8],
  [-1.8, -1.5, -1.18, -0.94, 0.1, 1.2, 1.5],
]

function fixture(edges, direction) {
  const normal = new Vector3(Math.cos(direction), 0, Math.sin(direction))
  const tangent = new Vector3(-normal.z, 0, normal.x)
  const board = serving([normal.x, normal.z], edges, along, bottom, top, -1.3, 1.14)
  // Every point of the clipped mesh lies in this oriented box, including
  // the bulging crust that extends beyond the outline of a cut face.
  function corners(i, pose) {
    const pts = []
    for (const x of [edges[i], edges[i + 1]])
      for (const y of [bottom, top])
        for (const z of along)
          pts.push(
            normal
              .clone()
              .multiplyScalar(x)
              .addScaledVector(up, y)
              .addScaledVector(tangent, z)
              .multiplyScalar(pose.size)
              .applyQuaternion(pose.q)
              .add(pose.p),
          )
    return pts
  }
  return { board, normal, tangent, corners }
}
const min = (pts, axis) => Math.min(...pts.map((p) => p.dot(axis)))
const max = (pts, axis) => Math.max(...pts.map((p) => p.dot(axis)))

test('all cut directions rotate into a row with open gaps at every frame', () => {
  for (const edges of shapes)
    for (const angle of [0, -Math.PI / 2, 2.42, -2.8]) {
      const { board, normal, corners } = fixture(edges, angle)
      for (let frame = 0; frame <= 48; frame++) {
        let end = -Infinity
        for (const i of board.slots.keys()) {
          const pose = board.pose(i, frame / 48, 0)
          const box = corners(i, pose)
          const across = normal.clone().applyQuaternion(pose.q)
          assert.ok(min(box, across) > end)
          assert.ok(Math.abs(min(box, up)) < 1e-8)
          end = max(box, across)
        }
      }
    }
})

test('any piece clears the row before turning, including both end crusts', () => {
  for (const edges of shapes) {
    const { board, normal, tangent, corners } = fixture(edges, 0.78)
    const row = board.slots.map((_, i) => corners(i, board.pose(i, 1, 0)))
    const q = board.pose(0, 1, 0).q
    const across = normal.clone().applyQuaternion(q)
    const toward = tangent.clone().applyQuaternion(q)
    for (const i of board.slots.keys())
      for (let frame = 0; frame <= 100; frame++) {
        const pts = corners(i, board.pose(i, 1, frame / 100))
        assert.ok(min(pts, up) > -1e-8)
        row.forEach((other, j) => {
          if (i === j) return
          assert.ok(
            min(pts, toward) > max(other, toward) ||
              min(pts, across) > max(other, across) ||
              max(pts, across) < min(other, across),
          )
        })
      }
  }
})

test('the selected cut face is horizontal, pointing up and seated on the board', () => {
  for (const edges of shapes) {
    const { board, normal, corners } = fixture(edges, -0.58)
    for (const [i, slot] of board.slots.entries()) {
      const pose = board.pose(i, 1, 1)
      const face = normal.clone().multiplyScalar(slot.side).applyQuaternion(pose.q)
      assert.ok(face.distanceTo(up) < 1e-8)
      if (i === 0) assert.equal(slot.side, 1)
      if (i === edges.length - 2) assert.equal(slot.side, -1)
      const pts = corners(i, pose)
      assert.ok(Math.abs(min(pts, up)) < 1e-8)
      assert.ok(max(pts, front) < table.front)
    }
  }
})

test("the kitchen's board holds every angled row and flat slice", () => {
  // A smaller board too: the slices are made to fit whatever there is.
  for (const room of [table, { half: 2.8, back: -1.9, front: 2 }])
    for (const edges of shapes) {
      const normal = [Math.cos(0.71), Math.sin(0.71)]
      const board = serving(normal, edges, along, bottom, top, -1.3, 1.14, [], room)
      const { corners } = fixture(edges, 0.71)
      for (const i of board.slots.keys()) {
        for (const out of [0, 1]) {
          for (const { x, z } of corners(i, board.pose(i, 1, out))) {
            assert.ok(Math.abs(x) < room.half)
            // Only the far corners of the row, behind the bread, pass the edge.
            assert.ok(z > room.back - 0.11 && z < room.front)
          }
        }
      }
    }
})

test('two facing fruit toppings have room to slide back without touching', () => {
  const gaps = [0.18, 0.62, 0.34]
  const edges = [-1.6, -0.78, 0, 0.75, 1.6]
  const tray = serving([1, 0], edges, along, bottom, top, 0, 1.14, gaps)
  for (let i = 0; i < gaps.length; i++) {
    const a = tray.slots[i],
      b = tray.slots[i + 1]
    const size = tray.pose(i, 1, 0).size
    assert.ok((b.x - a.x) / size - a.half - b.half >= gaps[i] - 1e-8)
  }
})

test('one to six slices fit the plate, cut side up, without sharing any space', () => {
  const radius = 2.66
  for (const angle of [0, -1.1, 2.78]) {
    const { board, normal, corners } = fixture(shapes.at(-1), angle)
    const order = [2, 0, 5, 3, 1, 4]
    for (let count = 1; count <= order.length; count++) {
      const selected = order.slice(0, count)
      const plate = board.plate(selected, radius)
      assert.deepEqual([...plate.keys()], selected)
      const boxes = []
      for (const [i, pose] of plate) {
        const face = normal.clone().multiplyScalar(board.slots[i].side).applyQuaternion(pose.q)
        assert.ok(face.dot(up) > 0.999999)
        const box = corners(i, pose)
        assert.ok(Math.abs(min(box, up)) < 1e-8)
        for (const p of box) assert.ok(Math.hypot(p.x, p.z) <= radius * 0.75 + 1e-8)
        const axes = [up.clone().applyQuaternion(pose.q), new Vector3()]
        axes[1].crossVectors(axes[0], up)
        for (const other of boxes)
          assert.ok(
            axes.some((axis) => min(box, axis) > max(other, axis) || min(other, axis) > max(box, axis)),
          )
        boxes.push(box)
      }
    }
  }
})
