import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLoaf, floor } from '../src/loaf.ts'
import {
  press,
  tug,
  mend,
  survey,
  underside,
  heightAt,
  nearEdge,
  onBoard,
  board,
  slab,
  sheer,
  torn,
  enough,
  pin,
  roller,
  seat,
  settle,
  bite,
  rollTo,
  lipAt,
} from '../src/sheet.ts'

const fresh = () => {
  const d = buildLoaf()
  return { xyz: d.pos.array, index: d.geo.index.array }
}
// Presses all over the dough until it gives no more, like a palm would.
function flatten(xyz, most = 80) {
  for (let round = 0; round < most; round++) {
    let gave = 0
    for (let k = 0; k < 12; k++) {
      const a = k * 2.4 + round,
        r = 1.2 * Math.sqrt((k + 0.5) / 12)
      gave += press(xyz, Math.cos(a) * r, Math.sin(a) * r, 0.05)
    }
    if (gave < 1e-3) break
  }
}
const lowest = (xyz) => {
  let y = 9
  for (let i = 1; i < xyz.length; i += 3) y = Math.min(y, xyz[i])
  return y
}

test('the board is a rounded rectangle', () => {
  assert.ok(onBoard(0, 0))
  assert.ok(onBoard(board.x - 0.01, 0))
  assert.ok(onBoard(0, -board.z + 0.01))
  assert.ok(!onBoard(board.x + 0.01, 0))
  assert.ok(!onBoard(board.x - 0.02, board.z - 0.02), 'its corners are cut off')
})

test('a ball of dough covers part of the board and stands tall', () => {
  const { xyz, index } = fresh()
  const s = survey(xyz, index)
  assert.ok(s.tall > 1.4)
  assert.ok(s.cover > 0.35 && s.cover < enough)
  assert.equal(s.holes, 0)
  assert.ok(heightAt(s, 0, 0) > 1.4)
  assert.equal(heightAt(s, 3, 0), 0)
  assert.ok(nearEdge(s, 1.4, 0))
  assert.ok(!nearEdge(s, 0, 0))
})

test('pressing levels the dough into a slab that spreads but never sinks into the table', () => {
  const { xyz, index } = fresh()
  const before = survey(xyz, index)
  assert.ok(press(xyz, 0, 0, 0.05) > 0)
  flatten(xyz)
  const s = survey(xyz, index)
  assert.ok(s.tall < slab * 1.2, `still ${s.tall} high`)
  assert.ok(s.cover > before.cover, 'it spread')
  assert.ok(s.cover < enough, 'pressing alone does not make the sheet')
  assert.equal(s.holes, 0)
  assert.ok(lowest(xyz) >= Math.fround(floor))
  // Once it is as thin as hands press it, pressing does next to nothing.
  assert.ok(press(xyz, 0, 0, 0.05) < 0.002)
})

test('pulling an edge draws the sheet out and thins it behind the hand', () => {
  const { xyz, index } = fresh()
  flatten(xyz)
  const before = survey(xyz, index)
  const edge = 1.7,
    was = heightAt(before, 1.1, 0)
  assert.ok(heightAt(before, edge + 0.6, 0) === 0, 'bare table to start with')
  const [x, z] = tug(xyz, edge, 0, 0.7, 0)
  assert.ok(Math.abs(x - (edge + 0.7)) < 1e-6 && Math.abs(z) < 1e-6)
  const s = survey(xyz, index)
  assert.ok(heightAt(s, edge + 0.6, 0) > 0, 'the dough reaches further')
  assert.ok(s.cover > before.cover)
  assert.ok(heightAt(s, 1.1, 0) < was, 'thinner behind the pull')
  // The far side of the dough is left where it was.
  assert.ok(Math.abs(heightAt(s, -1.5, 0) - heightAt(before, -1.5, 0)) < 0.02)
  assert.ok(lowest(xyz) >= Math.fround(floor))
})

test('a sheet pulled out to the board is enough, without tearing', () => {
  const { xyz, index } = fresh()
  flatten(xyz)
  for (const [x, z, dx, dz] of [
    [1.75, 0, 0.7, 0],
    [-1.75, 0, -0.7, 0],
    [1.5, 1.1, 0.75, 0.35],
    [-1.5, 1.1, -0.75, 0.35],
    [1.5, -1.1, 0.75, -0.35],
    [-1.5, -1.1, -0.75, -0.35],
  ])
    tug(xyz, x, z, dx, dz)
  const s = survey(xyz, index)
  assert.ok(s.cover >= enough, `covers ${s.cover}`)
  assert.equal(s.holes, 0)
})

test('dough pulled again and again in one place goes sheer, then tears, and can be mended', () => {
  const { xyz, index } = fresh()
  flatten(xyz)
  const base = underside(xyz)
  let s = survey(xyz, index),
    pulls = 0
  while (s.sheer === 0 && pulls++ < 30) {
    tug(xyz, 0.9, 0, 0.6, 0)
    s = survey(xyz, index)
  }
  assert.ok(s.sheer > 0, 'it went sheer')
  assert.equal(s.holes, 0, 'sheer comes before a tear')
  while (s.holes === 0 && pulls++ < 60) {
    tug(xyz, 0.9, 0, 0.6, 0)
    s = survey(xyz, index)
  }
  assert.ok(s.holes > 0, 'it tore')
  // Find the tear and pinch all round it.
  for (let pass = 0; pass < 12 && s.holes > 0; pass++) {
    for (let x = -3; x <= 3; x += 0.25)
      for (let z = -2; z <= 2; z += 0.25) {
        const h = heightAt(s, x, z)
        if (h > 0 && h - floor < sheer) mend(xyz, base, x, z)
      }
    s = survey(xyz, index)
  }
  assert.equal(s.holes, 0, 'mended')
  // The underside never leaves the table.
  for (let j = 0; j < base.length; j++)
    if (base[j]) assert.equal(xyz[j * 3 + 1], Math.fround(floor))
  assert.ok(torn < sheer && sheer < slab)
})

// The rolling pin: laid across the dough, pressed down on the ball as the
// game does, then rolled away and back.
function pinned() {
  const d = buildLoaf(),
    xyz = d.pos.array,
    lip = new Float32Array(xyz.length / 3)
  for (let j = 0; j < lip.length; j++) lip[j] = lipAt(d.unit[j * 3 + 1])
  const r = roller(0, 0.15)
  while (seat(xyz, r) > 0.62) press(xyz, 0, 0.15, 0.036, lip)
  settle(xyz, r)
  return { xyz, index: d.geo.index.array, lip, r }
}
function pass(xyz, r, to, lip, turn = 0) {
  const from = r.z
  let gave = 0
  for (let k = 1; k <= 20; k++) gave += rollTo(xyz, r, r.x, from + ((to - from) * k) / 20, lip, turn)
  return gave
}

test('a rolling pin rests on top of the dough, or on the bare table', () => {
  const { xyz } = fresh()
  let top = 0
  for (let i = 1; i < xyz.length; i += 3) top = Math.max(top, xyz[i])
  const on = seat(xyz, roller(0, 0))
  assert.ok(on > top - floor - 0.1 && on <= top - floor + 1e-6)
  assert.equal(seat(xyz, roller(0, 2.6)), 0, 'in front of the dough it lies on the table')
  const r = roller(0, 0)
  settle(xyz, r)
  assert.equal(r.level, on)
  assert.ok(r.pass < r.level && r.pass >= pin.thin)
})

test('a pass presses dough part of the way, never thinner than the pin rolls', () => {
  assert.ok(bite(1) < 1 && bite(1) > 0.4)
  assert.equal(bite(pin.thin), pin.thin)
  assert.equal(bite(0.05), 0.05, 'thinner dough is left as it is')
  assert.equal(bite(0), 0)
})

test('rolling presses the dough under the pin and never lifts it', () => {
  const { xyz, lip, r } = pinned(),
    before = xyz.slice(),
    was = r.level
  assert.ok(pass(xyz, r, -1.5, lip) > 0)
  for (let i = 1; i < xyz.length; i += 3) {
    assert.ok(xyz[i] <= before[i] + 1e-6)
    assert.ok(xyz[i] >= Math.fround(floor))
  }
  assert.ok(r.level < was - 0.1, 'the pin has sunk into the dough')
  assert.ok(r.level >= pin.thin)
  // Nothing under the barrel stands higher than the barrel.
  assert.ok(seat(xyz, r) <= r.level + 1e-4)
})

test('a pin held still does nothing', () => {
  const { xyz, lip, r } = pinned(),
    before = xyz.slice()
  assert.equal(rollTo(xyz, r, r.x, r.z, lip), 0)
  assert.deepEqual(xyz, before)
})

test('rolling away and back makes a sheet that fills the outline', () => {
  const { xyz, index, lip, r } = pinned()
  let passes = 0
  while (passes < 14 && survey(xyz, index).cover < enough) pass(xyz, r, passes++ % 2 ? 1.65 : -1.5, lip)
  assert.ok(passes >= 2 && passes <= 8, `took ${passes} passes`)
  for (let n = 0; n < 6; n++) pass(xyz, r, (passes + n) % 2 ? 1.65 : -1.5, lip)
  const s = survey(xyz, index)
  assert.ok(s.cover > 0.95)
  assert.ok(s.tall < slab + 0.1, 'it is flat')
  assert.equal(s.holes, 0)
  assert.equal(s.sheer, 0, 'a pin never rolls dough thin enough to tear')
  assert.ok(heightAt(s, 0, 0) - floor >= pin.thin - 0.01)
})

test('rolled dough stays on the floured part of the table', () => {
  const { xyz, lip, r } = pinned()
  for (let n = 0; n < 24; n++) pass(xyz, r, n % 2 ? 1.65 : -1.5, lip)
  for (let i = 0; i < xyz.length; i += 3) {
    assert.ok(Math.abs(xyz[i]) < board.x + 0.2)
    assert.ok(Math.abs(xyz[i + 2]) < board.z + 0.2)
    assert.ok((xyz[i] / 3.15) ** 2 + (xyz[i + 2] / 2.6) ** 2 < 1)
  }
})

test('dough turned on the table rolls out square to the table all the same', () => {
  const { xyz, index, lip, r } = pinned(),
    turn = 0.7
  for (let n = 0; n < 12; n++) pass(xyz, r, n % 2 ? 1.65 : -1.5, lip, turn)
  const s = survey(xyz, index, turn)
  assert.ok(s.cover > 0.9)
  assert.ok(s.tall < slab + 0.1)
})

test('sliding the pin along its own length does not spread the dough', () => {
  const { xyz, lip, r } = pinned()
  pass(xyz, r, -1, lip)
  const wide = () => {
    let w = 0
    for (let i = 0; i < xyz.length; i += 3) w = Math.max(w, Math.abs(xyz[i]))
    return w
  }
  const was = wide()
  for (let k = 1; k <= 10; k++) rollTo(xyz, r, 0.05 * k, r.z, lip)
  assert.ok(Math.abs(wide() - was) < 1e-3)
})
