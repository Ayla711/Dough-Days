import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { buildLoaf, floor } from '../src/loaf.ts'
import { sculpt } from '../src/sculpt.ts'

// sculpt() converts normalised pointer moves to pixels using the window size.
globalThis.innerWidth = 1000
globalThis.innerHeight = 1000
// Positions are stored as float32, so compare against the floor at that precision.
const FLOOR = Math.fround(floor)

// An orthographic camera looking straight at the loaf, as the app's knead view does.
function setup() {
  const dough = buildLoaf()
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 100)
  camera.position.set(0, 0.6, 10)
  camera.lookAt(0, 0.6, 0)
  camera.updateMatrixWorld()
  dough.loaf.updateMatrixWorld()
  const tools = sculpt(dough, camera)
  return { dough, camera, tools }
}
// Screen coordinate (0..1, y down) for a point in world space.
function screen(camera, x, y, z) {
  const v = new T.Vector3(x, y, z).project(camera)
  return [(v.x + 1) / 2, (1 - v.y) / 2]
}
function bounds(rest) {
  const b = new T.Box3()
  const v = new T.Vector3()
  for (let i = 0; i < rest.length; i += 3) b.expandByPoint(v.fromArray(rest, i))
  return b
}
const minY = (a) => {
  let m = Infinity
  for (let i = 1; i < a.length; i += 3) m = Math.min(m, a[i])
  return m
}

test('the bread shape sits on the floor and is wider than it is tall', () => {
  const { dough } = setup()
  const a = dough.pos.array
  assert.ok(minY(a) >= FLOOR)
  const b = bounds(a)
  const size = b.getSize(new T.Vector3())
  assert.ok(size.x > size.y, `loaf ${size.x} wide, ${size.y} tall`)
  assert.ok(size.x > size.z, 'loaf is slightly narrower front to back')
})

test('reshaping as a muffin gives a taller, rounder dough and clears seasoning', () => {
  const { dough } = setup()
  dough.seasoning.array.fill(1)
  const bread = bounds(dough.pos.array).getSize(new T.Vector3())
  dough.shape(true)
  const muffin = bounds(dough.pos.array).getSize(new T.Vector3())
  assert.ok(minY(dough.pos.array) >= FLOOR)
  assert.ok(muffin.y / muffin.x > bread.y / bread.x)
  assert.ok(Math.abs(muffin.x - muffin.z) < 0.15, 'muffin is round from above')
  assert.ok(dough.seasoning.array.every((s) => s === 0))
})

test('a stroke that misses the dough does not start, except rotate', () => {
  const { tools, dough } = setup()
  assert.equal(tools.begin(1, 'press', 0.02, 0.02), false)
  assert.equal(tools.strokes.size, 0)
  assert.equal(tools.begin(2, 'rotate', 0.02, 0.02), true)
  const before = tools.rest.slice()
  tools.move(2, 0.12, 0.02)
  assert.ok(dough.loaf.rotation.y > 1, 'dragging turns the loaf')
  assert.deepEqual(tools.rest, before, 'rotating does not deform the dough')
  tools.end(2)
  assert.equal(tools.strokes.size, 0)
})

test('pressing makes a dent with a raised rim around it', () => {
  const { tools, camera } = setup()
  const before = tools.rest.slice()
  const [x, y] = screen(camera, 0, 0.7, 5)
  assert.ok(tools.begin(1, 'press', x, y))
  const { point, normal } = tools.strokes.get(1)
  const v = new T.Vector3()
  let centre = 0,
    rim = -Infinity
  for (let i = 0; i < before.length; i += 3) {
    const d = v.fromArray(before, i).distanceTo(point)
    const moved = v.fromArray(tools.rest, i).sub(new T.Vector3().fromArray(before, i)).dot(normal)
    if (d < 0.08) centre = Math.min(centre, moved)
    if (d > 0.45 && d < 0.58) rim = Math.max(rim, moved)
  }
  assert.ok(centre < -0.05, `centre pushed in by ${centre}`)
  assert.ok(rim > 0, `rim pushed out by ${rim}`)
  tools.end(1)
})

test('repeated deep pokes never push the dough through the floor', () => {
  const { tools, camera } = setup()
  for (let k = 0; k < 15; k++) {
    const [x, y] = screen(camera, 0.2 * (k % 3) - 0.2, 0.25, 5)
    if (!tools.begin(k, 'poke', x, y)) continue
    for (let s = 0; s < 6; s++) tools.move(k, x, y + s * 0.004, false, 1)
    tools.end(k)
  }
  assert.ok(minY(tools.rest) >= FLOOR)
  for (let i = 0; i < tools.rest.length; i += 3)
    assert.ok(new T.Vector3().fromArray(tools.rest, i).length() <= 3.15 + 1e-6)
})

test('flattening lowers and spreads the dough while staying above the floor', () => {
  const { tools, camera } = setup()
  const before = bounds(tools.rest)
  const [x, y] = screen(camera, 0, 0.8, 5)
  assert.ok(tools.begin(1, 'flatten', x, y))
  for (let s = 0; s < 40; s++) tools.move(1, x + (s % 2) * 0.01, y, false, 1)
  tools.end(1)
  const after = bounds(tools.rest)
  assert.ok(after.max.y < before.max.y - 0.1, `top ${before.max.y} -> ${after.max.y}`)
  assert.ok(after.max.x > before.max.x, 'dough spreads sideways')
  assert.ok(minY(tools.rest) >= FLOOR)
})

test('a move with a set force presses that hard however long the stroke has run', () => {
  const top = (force, moves) => {
    const { tools, camera } = setup()
    const [x, y] = screen(camera, 0, 0.8, 5)
    assert.ok(tools.begin(1, 'flatten', x, y))
    const from = bounds(tools.rest).max.y
    const steps = []
    for (let s = 0; s < moves; s++) {
      tools.move(1, x, y, false, 1, force)
      steps.push(bounds(tools.rest).max.y)
    }
    return { from, steps }
  }
  // Each of many equal pushes lowers the dough by about the same share.
  const { from, steps } = top(0.05, 12)
  const first = 1 - steps[0] / from,
    last = 1 - steps[11] / steps[10]
  assert.ok(first > 0.01, `first push lowers it by ${first}`)
  assert.ok(Math.abs(last - first) < first * 0.5, `first ${first}, twelfth ${last}`)
  // A harder push goes further.
  assert.ok(top(0.1, 1).steps[0] < top(0.05, 1).steps[0])
})

test('two hands pulling apart stretch both sides independently', () => {
  const { tools, camera } = setup()
  const before = bounds(tools.rest)
  const [lx, ly] = screen(camera, -1.3, 0.5, 5)
  const [rx, ry] = screen(camera, 1.3, 0.5, 5)
  assert.ok(tools.begin(1, 'pull', lx, ly))
  assert.ok(tools.begin(2, 'pull', rx, ry))
  assert.equal(tools.strokes.size, 2)
  for (let s = 1; s <= 10; s++) {
    tools.move(1, lx - s * 0.01, ly)
    tools.move(2, rx + s * 0.01, ry)
  }
  const after = bounds(tools.rest)
  assert.ok(after.min.x < before.min.x - 0.1, 'left side pulled out')
  assert.ok(after.max.x > before.max.x + 0.1, 'right side pulled out')
  tools.end(1)
  assert.equal(tools.strokes.size, 1)
  assert.ok(tools.strokes.has(2))
  tools.end(2)
  assert.ok(minY(tools.rest) >= FLOOR)
})

test('a single pull is bounded however far the pointer travels', () => {
  const { tools, camera } = setup()
  const [x, y] = screen(camera, 1.3, 0.5, 5)
  tools.begin(1, 'pull', x, y)
  for (let s = 1; s <= 200; s++) tools.move(1, x + s * 0.02, y)
  const s = tools.strokes.get(1)
  assert.ok(s.travel <= 1.38 + 0.21 + 1e-6, `travel ${s.travel}`)
  assert.ok(bounds(tools.rest).max.x < 3.15 + 1e-6)
  tools.end(1)
})

test('dust and glaze paint seasoning without moving the dough', () => {
  const { tools, camera, dough } = setup()
  const before = tools.rest.slice()
  const [x, y] = screen(camera, 0, 0.7, 5)
  tools.begin(1, 'glaze', x, y)
  tools.move(1, x + 0.02, y)
  tools.end(1)
  tools.begin(2, 'dust', x, y)
  for (let s = 0; s < 10; s++) tools.move(2, x + s * 0.005, y)
  tools.end(2)
  assert.deepEqual(tools.rest, before)
  const coat = dough.seasoning.array
  let cinnamon = 0,
    butter = 0
  for (let i = 0; i < coat.length; i += 2) {
    assert.ok(coat[i] >= 0 && coat[i] <= 1 && coat[i + 1] >= 0 && coat[i + 1] <= 1)
    cinnamon += coat[i] > 0
    butter += coat[i + 1] > 0
  }
  assert.ok(cinnamon > 0, 'cinnamon applied')
  assert.ok(butter > 0, 'butter applied')
  // Painting is local: most of the surface stays bare.
  assert.ok(butter < coat.length / 2 / 4)
})

test('dust takes the chosen powder colour and glazed dough holds less of it', () => {
  const { tools, camera, dough } = setup()
  const [x, y] = screen(camera, 0, 0.7, 5)
  tools.powder.splice(0, 3, 0.26, 0.14, 0.085)
  const total = () => {
    let sum = 0
    for (let i = 0; i < dough.seasoning.array.length; i += 2) sum += dough.seasoning.array[i]
    return sum
  }
  const real = Math.random
  Math.random = () => 0.8
  try {
    tools.begin(1, 'dust', x, y)
    tools.end(1)
    const bare = total()
    assert.ok(bare > 0)
    const coat = dough.seasoning.array,
      tone = dough.tone.array
    let most = 0
    for (let j = 1; j < coat.length / 2; j++) if (coat[j * 2] > coat[most * 2]) most = j
    // The most dusted point has moved from flour white toward cocoa.
    assert.ok(tone[most * 3] < 0.9, `tone ${tone[most * 3]}`)
    dough.shape()
    tools.restore()
    tools.begin(2, 'glaze', x, y)
    for (let s = 0; s < 6; s++) tools.move(2, x, y + s * 0.001)
    tools.end(2)
    tools.begin(3, 'dust', x, y)
    tools.end(3)
    assert.ok(total() < bare * 0.8, `${total()} on glaze, ${bare} on bare dough`)
  } finally {
    Math.random = real
  }
})

test('the spring settles the visible surface onto the sculpted shape', () => {
  const { tools, camera, dough } = setup()
  const [x, y] = screen(camera, 0, 0.7, 5)
  tools.begin(1, 'press', x, y)
  tools.end(1)
  const shown = dough.pos.array
  const gap = () => {
    let m = 0
    for (let i = 0; i < shown.length; i++) m = Math.max(m, Math.abs(shown[i] - tools.rest[i]))
    return m
  }
  assert.ok(gap() > 0.05)
  let frames = 0
  while (tools.step(1 / 60)) frames++
  assert.ok(frames > 0 && frames < 120)
  assert.ok(gap() < 0.01, `still ${gap()} away`)
  assert.ok(minY(shown) >= FLOOR)
})

test('restore puts back a saved shape and drops open strokes', () => {
  const { tools, camera, dough } = setup()
  const saved = dough.pos.array.slice()
  const [x, y] = screen(camera, 0, 0.7, 5)
  tools.begin(1, 'press', x, y)
  assert.notDeepEqual(tools.rest, saved)
  tools.restore(saved)
  assert.equal(tools.strokes.size, 0)
  assert.deepEqual(tools.rest, saved)
  assert.deepEqual(dough.pos.array, saved)
})
