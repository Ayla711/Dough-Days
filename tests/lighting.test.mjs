import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { project, samples } from '../src/boardLight.ts'
import { well } from '../src/plate.ts'
import { columns, rows, deposit, sheetRelief } from '../src/relief.ts'
import { section, sectionGrid, inside, bottomAt } from '../src/section.ts'

test('upright slices cast longer shadows and have a smaller footprint than flat ones', () => {
  const points = []
  for (const x of [0, 0.32])
    for (const y of [0, 1.6]) for (const z of [-1, 1]) points.push(new Vector3(x, y, z))
  function pose(angle, lift = 0) {
    return project(
      points,
      new Matrix4().compose(
        new Vector3(0, well + lift, 0),
        new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle),
        new Vector3(1, 1, 1),
      ),
    )
  }
  const upright = pose(0),
    flat = pose(Math.PI / 2)
  // The window is to the right, so shadows run to the left.
  const left = (poly) => Math.min(...poly.map(([x]) => x))
  const length = (s) => left(s.foot) - left(s.cast)
  assert.ok(length(upright) > 4 * length(flat))
  assert.ok(Math.min(...flat.foot.map(([x]) => x)) < -1.5)
  const lifted = pose(0.42, 0.25)
  assert.equal(lifted.foot.length, 0)
  assert.equal(lifted.near.length, 0)
  assert.ok(lifted.cast.length > 2)
})

test('a slice thinner than the vertex spacing still casts a shadow', () => {
  const pts = samples([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 2, 3, 0], [1, 0], -0.1, 0.1, 0)
  assert.ok(pts.some((p) => Math.abs(p.x - 0.1) < 1e-6))
  assert.ok(pts.some((p) => Math.abs(p.x + 0.1) < 1e-6))
  assert.ok(pts.every((p) => Math.abs(p.x) < 0.101))
})

test('paste builds up locally, stays bounded and preserves separate gloss', () => {
  const data = new Uint8Array(columns * rows * 2)
  const k = ((columns * rows) / 2 + columns / 2) * 2
  const pass = (gloss) => deposit(data, 3, 1.5, 0.5, 0.5, 0.24, gloss)
  pass(1)
  const h = data[k]
  assert.ok(h > 0 && h < 255)
  assert.equal(data[k + 1], 255)
  pass(0.15)
  assert.ok(data[k] > h)
  assert.ok(data[k + 1] < 50)
  for (let i = 0; i < 50; i++) pass(0.15)
  assert.ok(data[k] > 170 && data[k] < 255)
  assert.equal(data[0], 0)
})

import { fermentation } from '../src/ferment.ts'
import { buildLoaf } from '../src/loaf.ts'
import { interior, intersectFilling } from '../src/interior.ts'
import { measure } from '../src/fold.ts'
import { fruitShape } from '../src/fruit.ts'

test('the face follows both arcs and closes on the same curved bench as the crust', () => {
  const { geo, pos } = buildLoaf()
  for (const angle of [0, 0.55, Math.PI / 2, -2.2]) {
    const face = section(pos.array, geo.index.array, { d: 0.12, n: [Math.cos(angle), Math.sin(angle)] }, 0.16)
    assert.ok(face)
    assert.ok(inside(face, face.cx, face.cy))
    assert.ok(!inside(face, face.from + 0.001, 0.17))
    assert.ok(!inside(face, face.cx, 0.16))
    const grid = sectionGrid(face)
    const { position, edge } = grid.attributes
    let foot = 0
    for (let j = 0; j < face.border.length; j++) {
      const k = position.count - face.border.length + j
      const [x, y] = face.border[j]
      assert.ok(Math.abs(position.getX(k) + face.from - x) < 1e-6)
      assert.ok(Math.abs(position.getY(k) + face.low - y) < 1e-6)
      assert.ok(edge.getX(k) < 1e-5)
      if (Math.abs(y - bottomAt(x, 0.16)) < 1e-4) foot++
    }
    assert.ok(foot > 35)
    grid.dispose()
  }
})

test('a fresh stroke retains a ridge even on a covered face, and does not repaint the rest', () => {
  const data = new Uint8Array(columns * rows * 2)
  for (let i = 0; i < 8; i++) deposit(data, 3, 1.5, 0.5, 0.5, 0.45, 1)
  const old = data.slice()
  deposit(data, 3, 1.5, 0.5, 0.5, 0.2, 0.15, old, new Uint8Array(columns * rows))
  const k = columns * rows + columns
  assert.ok(data[k + 22] > data[k])
  assert.ok(data[k + 1] < old[k + 1])
  assert.equal(data[k + 44], old[k + 44])
})

test('all fruits have physical sides, with a taller blueberry than kiwi', () => {
  const image = new Uint8ClampedArray(128 * 128 * 4).fill(255)
  const sizes = ['strawberry', 'kiwi', 'blueberry', 'banana', 'fig'].map((kind) => {
    const shape = fruitShape(kind, 0, image)
    shape.computeBoundingBox()
    const height = shape.boundingBox.max.z
    assert.ok(height > 0.07)
    assert.ok(shape.attributes.normal.array.every(Number.isFinite))
    shape.dispose()
    return height
  })
  assert.ok(sizes[2] > sizes[1])
})

test('slicing selects the actual folded ingredients, including sparse and empty fillings', () => {
  const strip = measure(new Float32Array([-2.6, 0.015, -2, 2.6, 0.19, 2]))
  const loaf = new Float32Array([-1.6, 0.015, -1.5, 1.6, 1.7, 1.5])
  const fill = { spread: null, strokes: [], pieces: [] }
  assert.deepEqual(interior(strip, fill, loaf, 0.16, []), [])
  const dough = buildLoaf()
  for (const kind of ['walnuts', 'cranberries', 'chips', 'olives', 'petals', 'pistachios', 'raisins']) {
    fill.pieces = [{ x: 0.18, z: 0.36, kind, turn: 0.3, size: 1, cut: 0 }]
    const pieces = fermentation(strip, fill, dough.unit).finish(dough.pos.array, 0.16)
    const bits = interior(strip, fill, loaf, 0.16, pieces)
    const x = bits[0].x
    assert.equal(intersectFilling(bits, { n: [1, 0], d: x })[0].piece.kind, kind)
    assert.equal(intersectFilling(bits, { n: [1, 0], d: x + 0.44 }).length, 0)
  }
  const smear = interior(strip, { spread: 'jam', strokes: [[0, 0.5]], pieces: [] }, loaf, 0.16, [])
  assert.ok(intersectFilling(smear, { n: [1, 0], d: 0 }).length > 0)
  assert.equal(intersectFilling(smear, { n: [1, 0], d: 1.15 }).length, 0)
})

test('sheet paste keeps a spoon ridge, builds in passes and replays without sample-rate buildup', () => {
  const sheet = sheetRelief(6.8, 5.2, .4)
  const pass = () => {
    const dab = sheet.stroke()
    for (let i = -12; i <= 12; i++) dab(i * .05, 0)
    return dab
  }
  const dab = pass()
  const middle = sheet.height(0, 0)
  assert.ok(middle > .04)
  assert.ok(sheet.height(0, .26) > middle)
  assert.equal(sheet.height(0, .45), 0)
  const before = sheet.heights.slice()
  for (let i = 0; i < 100; i++) dab(0, 0)
  assert.deepEqual(sheet.heights, before)
  pass()
  assert.ok(sheet.height(0, 0) > middle)
  for (let i = 0; i < 10; i++) pass()
  assert.ok(sheet.height(0, .26) <= .115)
  sheet.heights.fill(0)
  pass()
  assert.deepEqual(sheet.heights, before)
})
