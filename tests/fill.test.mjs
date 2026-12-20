import test from 'node:test'
import assert from 'node:assert/strict'
import { grid } from '../src/sheet.ts'
import {
  sprinkles,
  spreads,
  maxSprinkles,
  maxPieces,
  margin,
  noFilling,
  copyFilling,
  sprinkled,
  fillers,
  mayAdd,
  onSheet,
  land,
  fence,
} from '../src/fill.ts'

// A survey of a plain rectangular sheet, 4 wide and 2.4 deep, 0.2 thick.
function slabSurvey(halfX = 2, halfZ = 1.2) {
  const across = Math.round((grid.x * 2) / grid.cell),
    deep = Math.round((grid.z * 2) / grid.cell),
    high = new Float32Array(across * deep)
  for (let z = 0; z < deep; z++)
    for (let x = 0; x < across; x++) {
      const wx = (x + 0.5) * grid.cell - grid.x,
        wz = (z + 0.5) * grid.cell - grid.z
      if (Math.abs(wx) < halfX && Math.abs(wz) < halfZ) high[z * across + x] = 0.2
    }
  return { high, cover: 1, tall: 0.2, sheer: 0, holes: 0 }
}
// Numbers from 0 to 1 that repeat from run to run.
function dice(seed = 7) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

test('every sprinkle has cut-outs inside their cells, every paste a look', () => {
  for (const k of Object.keys(sprinkles)) {
    const { cuts, wide } = sprinkles[k]
    assert.ok(cuts.length >= 8, k)
    assert.ok(wide > 0.1 && wide < 0.5, k)
    for (const [x, y, w, h, foot] of cuts) {
      assert.ok(x - w / 2 > 0 && x + w / 2 < 1, k)
      assert.ok(y - h / 2 > 0 && foot < 1 && foot > y, k)
    }
  }
  assert.deepEqual(Object.keys(spreads), ['jam', 'chocolate', 'sesame', 'lemon', 'peanut', 'pistachioCream', 'preserve', 'cheese'])
})

test('a sprinkle lands on the sheet, near the hand, clear of the edge and of others', () => {
  const s = slabSurvey(),
    f = noFilling(),
    rand = dice()
  for (let i = 0; i < 400; i++) {
    const p = land(f, s, 'walnuts', 0.5, 0.2, rand)
    if (p) f.pieces.push(p)
  }
  assert.ok(f.pieces.length > 5, 'some land')
  assert.ok(f.pieces.length < 30, 'but they do not pile up: ' + f.pieces.length)
  for (const p of f.pieces) {
    assert.ok(Math.hypot(p.x - 0.5, p.z - 0.2) < 0.36)
    assert.ok(p.cut >= 0 && p.cut < sprinkles.walnuts.cuts.length)
    assert.ok(Math.abs(p.turn) <= sprinkles.walnuts.turn)
  }
  for (const a of f.pieces)
    for (const b of f.pieces)
      if (a !== b) assert.ok(Math.hypot(a.x - b.x, (a.z - b.z) * 1.4) >= sprinkles.walnuts.wide * 0.99)
  // Let go over the bare table, nothing lands.
  assert.equal(land(noFilling(), s, 'walnuts', 3, 2, rand), undefined)
  // At the very edge a piece would hang over, so it doesn't land there.
  const edge = noFilling()
  for (let i = 0; i < 200; i++) {
    const p = land(edge, s, 'petals', 1.98, 0, rand)
    if (p) edge.pieces.push(p)
  }
  for (const p of edge.pieces) assert.ok(p.x < 2 - sprinkles.petals.wide * 0.4)
})

test('two kinds of sprinkles at most, and a full sheet takes no more', () => {
  const f = noFilling(),
    piece = (kind, x) => ({ kind, x, z: 0, cut: 0, turn: 0, size: 1 })
  assert.ok(mayAdd(f, 'petals'))
  f.pieces.push(piece('petals', 0), piece('chips', 1))
  assert.equal(maxSprinkles, 2)
  assert.ok(mayAdd(f, 'petals') && mayAdd(f, 'chips'))
  assert.ok(!mayAdd(f, 'olives'))
  assert.deepEqual(sprinkled(f), ['petals', 'chips'])
  while (f.pieces.length < maxPieces) f.pieces.push(piece('petals', 0))
  assert.ok(!mayAdd(f, 'petals'))
})

test('what was used: the paste only once it is spread, then the sprinkles', () => {
  const f = noFilling()
  f.spread = 'jam'
  assert.deepEqual(fillers(f), [])
  f.strokes.push([0, 0, 0.1, 0])
  f.pieces.push({ kind: 'walnuts', x: 0, z: 0, cut: 0, turn: 0, size: 1 })
  assert.deepEqual(fillers(f), ['jam', 'walnuts'])
  // A copy is its own: changing it leaves the first alone.
  const twin = copyFilling(f)
  twin.strokes[0].push(9, 9)
  twin.pieces[0].x = 5
  twin.spread = 'cheese'
  assert.deepEqual(f.strokes[0], [0, 0, 0.1, 0])
  assert.equal(f.pieces[0].x, 0)
  assert.equal(f.spread, 'jam')
})

test('the fence keeps paste a margin in from the edge of the sheet', () => {
  const s = slabSurvey(),
    { inside, across } = fence(s)
  const at = (x, z) => inside[Math.floor((z + grid.z) / grid.cell) * across + Math.floor((x + grid.x) / grid.cell)]
  assert.equal(at(0, 0), 1)
  assert.equal(at(2.5, 0), 0, 'bare table')
  // Paste may go where the fence is over a half: not at the rim, but from
  // about the margin inward.
  assert.ok(at(1.95, 0) < 0.5)
  assert.ok(at(2 - margin * 1.6, 0) > 0.5)
  assert.ok(at(0, 1.15) < 0.5)
  assert.ok(onSheet(s, 1.95, 0) && !onSheet(s, 1.95, 0, margin))
  assert.ok(onSheet(s, 1.5, 0, margin))
})

test('sprinkle atlases have a 192px piece and matching shadow for every cut', async () => {
  const { readFileSync } = await import('node:fs')
  for (const [key, kind] of Object.entries(sprinkles)) {
    const data = readFileSync(new URL('../public/fill/' + key + '.webp', import.meta.url))
    // Extended WebP stores canvas dimensions as two 24-bit values minus one.
    assert.equal(data.toString('ascii', 12, 16), 'VP8X', key)
    assert.equal(data.readUIntLE(24, 3) + 1, 192 * kind.cuts.length, key)
    assert.equal(data.readUIntLE(27, 3) + 1, 384, key)
  }
})
