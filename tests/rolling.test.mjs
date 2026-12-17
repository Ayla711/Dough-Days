import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLoaf } from '../src/loaf.ts'
import { rolling } from '../src/rolling.ts'
import { lipAt, survey, slab, enough, roller, steer } from '../src/sheet.ts'

test('the axle turns across a curved stroke and stays put when it reverses', () => {
  const r = roller()
  for (const [x, z] of [
    [1, 0],
    [-1, 0],
    [1, -1],
    [0, -1],
    [0, 1],
  ]) {
    const { ax, az } = r
    steer(r, x, z)
    assert.ok(Math.abs(x * r.ax + z * r.az) < 0.015)
    assert.ok(ax * r.ax + az * r.az >= 0)
    assert.ok(Math.abs(Math.hypot(r.ax, r.az) - 1) < 1e-6)
  }
})

test('pickup leaves the dough intact, then a single continuous drag can roll a full sheet in all directions', () => {
  const dough = buildLoaf(),
    rest = dough.pos.array.slice()
  for (let i = 0; i < rest.length; i += 3) dough.lip.array[i / 3] = lipAt(dough.unit[i + 1])
  const clay = { rest, wake() {}, smooth() {} }
  let pose
  const roll = rolling(
    dough,
    clay,
    { left: -5, right: 5, top: 3.24, bottom: -2.4 },
    {
      lay(...a) {
        pose = a
      },
      shade: null,
    },
  )
  roll.frame(0.05)
  const dock = pose.slice(0, 3)
  assert.ok(roll.hitPin(0.07, 0.63))
  assert.ok(!roll.hitPin(0.5, 0.5))
  assert.ok(!roll.begin(1, 0.5, 0.5))
  roll.take()
  roll.frame(0.5)
  assert.deepEqual(rest, dough.pos.array)
  roll.begin(1, 0.5, 0.45)
  const move = (x, y) => {
    roll.move(1, x, y)
    roll.frame(0.04)
    return pose[4]
  }
  assert.ok(Math.abs(Math.cos(move(0.72, 0.45))) < 0.01)
  move(0.28, 0.45)
  const diagonal = move(0.5, 0.3)
  assert.ok(Math.abs(Math.sin(diagonal) * Math.cos(diagonal)) > 0.4)
  assert.ok(Math.abs(Math.sin(move(0.5, 0.6))) < 0.01)
  move(0.5, 0.3)
  roll.end(1)
  const { tall, holes, cover } = survey(rest, dough.geo.index.array)
  assert.ok(cover >= enough)
  assert.ok(tall < slab + 0.1)
  assert.equal(holes, 0)
  roll.putAway()
  roll.frame(0.5)
  assert.deepEqual(pose.slice(0, 3), dock)
})
