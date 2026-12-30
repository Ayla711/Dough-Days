import test from 'node:test'
import assert from 'node:assert/strict'
import {
  offered,
  stays,
  rest,
  carried,
  drawn,
  chop,
  spreading,
  follow,
  arrived,
  reach,
  measure,
  ready,
} from '../src/knife.ts'

test('the bread knife is out until the pieces are laid, then the spreading knife, and neither on the plate', () => {
  assert.equal(offered({ finish: false, laid: false, plated: false }), null)
  assert.equal(offered({ finish: true, laid: false, plated: false }), 'bread')
  assert.equal(offered({ finish: true, laid: true, plated: false }), 'spreader')
  assert.equal(offered({ finish: true, laid: true, plated: true }), null)
})

test('a knife in hand goes back by itself once it is not the one on the table', () => {
  assert.equal(stays('bread', 'bread'), 'bread')
  assert.equal(stays('bread', 'spreader'), 'hands')
  assert.equal(stays('spreader', null), 'hands')
  assert.equal(stays('hands', 'bread'), 'hands')
})

test('a knife at rest lies flat on the table where it is kept', () => {
  const p = rest({ x: 4, z: -0.2, yaw: -1.7 }, -0.2)
  assert.deepEqual(p, { x: 4, y: -0.2, z: -0.2, yaw: -1.7, pitch: 0, roll: 0 })
})

test('in hand the bread knife turns toward its edge and the spreading knife dips its blade', () => {
  const bread = carried('bread', 1, 2, 1.9),
    spreader = carried('spreader', 1, 2, 1.1)
  assert.equal(bread.y, 1.9)
  assert.ok(bread.roll > 0.5 && bread.roll < Math.PI / 2)
  assert.equal(spreader.roll, 0)
  assert.ok(spreader.pitch < 0)
  assert.equal(bread.yaw, ready)
})

test('a cut being drawn lays the blade back along the way the hand has come', () => {
  // Drawn toward the player (+z): the tip points away, to where it began.
  const p = drawn([0, -2], [0, 1], 2)
  assert.ok(Math.abs(p.yaw + Math.PI / 2) < 1e-9)
  assert.equal(p.x, 0)
  assert.equal(p.z, 1)
  // Too short to have a direction: carried as it was.
  assert.equal(drawn([0, 0], [0.05, 0.05], 2).yaw, ready)
})

test('a cut takes the knife from the crust down to the board along the cut', () => {
  const cut = { x: 0.5, z: 0.2, yaw: -Math.PI / 2, top: 2, bottom: 0.03 }
  assert.equal(chop(cut, 0).y, 2)
  assert.ok(Math.abs(chop(cut, 1).y - 0.03) < 1e-9)
  let last = Infinity
  for (let k = 0; k <= 1.001; k += 0.05) {
    const p = chop(cut, k)
    assert.ok(p.y <= last + 1e-9)
    last = p.y
    // It saws along the cut, never across it, standing on its edge.
    assert.ok(Math.abs(p.x - cut.x) < 1e-9)
    assert.ok(Math.abs(p.z - cut.z) <= 0.33)
    assert.ok(p.roll > 1.2)
  }
  // It has stopped sawing by the time it reaches the board, and stays there.
  assert.ok(Math.abs(chop(cut, 1).z - cut.z) < 1e-9)
  assert.deepEqual(chop(cut, 1.4), chop(cut, 1))
})

test('the shown knife closes in on its goal, turning the short way round', () => {
  let shown = rest({ x: 4, z: 0, yaw: 3 }, 0)
  const goal = { ...spreading(0, 0.4, 1), yaw: -3 }
  const first = follow(shown, goal, 0.5)
  // From 3 to -3 the short way is on through pi, not back through zero.
  assert.ok(first.yaw > 3)
  for (let i = 0; i < 60; i++) shown = follow(shown, goal, 0.3)
  assert.ok(arrived(shown, goal))
  assert.ok(!arrived(rest({ x: 4, z: 0, yaw: 3 }, 0), goal))
})

test('a knife put back is lifted over to its place, not slid along the table', () => {
  const goal = rest({ x: 4, z: 0, yaw: -1.7 }, 0)
  let shown = { x: 0, y: 0, z: 0, yaw: -1.7, pitch: 0, roll: 0 },
    high = 0
  for (let i = 0; i < 80; i++) {
    shown = follow(shown, goal, 0.2, 0.8)
    high = Math.max(high, shown.y)
    assert.ok(shown.y <= 0.8 + 1e-9)
  }
  assert.ok(high > 0.3)
  assert.ok(arrived(shown, goal))
})

test('how far a point is from a knife lying between two screen points', () => {
  assert.equal(reach(5, 3, 0, 0, 10, 0), 3)
  assert.equal(reach(-4, 0, 0, 0, 10, 0), 4)
  assert.equal(reach(13, 4, 0, 0, 10, 0), 5)
  assert.equal(reach(1, 1, 2, 2, 2, 2), Math.SQRT2)
})

test('a knife is measured from its heel: handle behind it, blade before it', () => {
  // The bread knife as it is modelled: 143 mm of handle, 229 mm of blade.
  const knife = measure(-0.143, 0.229, 0)
  assert.equal(knife.handle, -0.143)
  assert.equal(knife.blade, 0)
  assert.equal(knife.tip, 0.229)
  assert.ok(Math.abs(knife.long - 0.372) < 1e-9)
  // A heel given outside the model is kept inside it.
  assert.equal(measure(-1, 2, 5).blade, 2)
  assert.equal(measure(-1, 2, -5).blade, -1)
})
