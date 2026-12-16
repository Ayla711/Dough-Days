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
