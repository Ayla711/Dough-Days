import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ready,
  shots,
  dissolve,
  hold,
  filed,
  stepsOf,
  opens,
  film,
  length,
  at,
  ease,
  inside,
  look,
  transform,
} from '../src/renders.ts'

const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what ?? ''} ${a} vs ${b}`)
const same = (a, b, what) => a.forEach((v, i) => near(v, b[i], what))

test('until the renders are in, the film is off and made of stand-ins', () => {
  assert.equal(ready, false)
  assert.ok(shots.length > 0)
  for (const s of shots) assert.equal(s.file, '', s.id)
})

test('a visit opens with the film once, when there is one, unless told not to', () => {
  // opens(seen, real, preview, quiet)
  assert.equal(opens(false, true, false, false), true)
  assert.equal(opens(true, true, false, false), false, 'not a second time')
  assert.equal(opens(false, false, false, false), false, 'no renders yet')
  assert.equal(opens(false, true, false, true), false, '?intro=off')
  assert.equal(opens(true, false, true, false), true, '?intro plays it whatever')
})

test('a shot that shows a step names one the game has, and the steps come in the order they are played', async () => {
  const { flow } = await import('../src/flow.ts')
  const played = flow(false),
    shown = shots.flatMap(stepsOf)
  for (const step of shown) assert.ok(played.includes(step), step)
  // Every step of the full bake has its shot.
  assert.deepEqual([...new Set(shown)], played)
  for (let i = 1; i < shown.length; i++) assert.ok(played.indexOf(shown[i]) >= played.indexOf(shown[i - 1]), shown[i])
  assert.deepEqual(stepsOf({}), [])
  assert.deepEqual(stepsOf({ step: 'knead' }), ['knead'])
  assert.deepEqual(stepsOf({ step: ['shape', 'proof'] }), ['shape', 'proof'])
})

test('the film is fourteen shots, numbered so their files sort in order', () => {
  assert.equal(shots.length, 14)
  assert.equal(length(), 46.5)
  shots.forEach((s, i) => assert.equal(s.id, 's' + String(i + 1).padStart(2, '0')))
  assert.deepEqual(filed('s07'), { file: 'intro/s07.mp4', poster: 'intro/s07.webp' })
  assert.equal(film(filed('s07').file), true)
  assert.equal(film(filed('s07').poster), false)
  // The game's name is over the first shot only; every other shot has a line.
  assert.deepEqual(shots.filter((s) => s.title).map((s) => s.id), ['s01'])
  for (const s of shots.slice(1)) assert.ok(s.caption, s.id)
})

test('each shot has a name, a time and two frames to move between', () => {
  assert.equal(new Set(shots.map((s) => s.id)).size, shots.length)
  for (const s of shots) {
    assert.ok(s.id && s.name, s.id)
    // Long enough to dissolve in and out of.
    assert.ok(s.seconds > 2 * dissolve, s.id)
    for (const f of [s.from, s.to]) {
      assert.equal(f.length, 3, s.id)
      assert.ok(f[2] >= 1, s.id + ' zoom')
    }
  }
  assert.ok(hold > dissolve)
})

test('the film is as long as its shots', () => {
  assert.equal(length(), shots.reduce((sum, s) => sum + s.seconds, 0))
  assert.equal(length([]), 0)
  assert.equal(length([{ seconds: 2 }, { seconds: 1.5 }]), 3.5)
})

test('a time falls in one shot, some way through it', () => {
  const list = [
    { id: 'a', seconds: 2 },
    { id: 'b', seconds: 4 },
    { id: 'c', seconds: 1 },
  ]
  const first = at(0, list)
  assert.equal(first.shot.id, 'a')
  assert.equal(first.index, 0)
  assert.equal(first.start, 0)
  assert.equal(first.through, 0)
  // A shot ends where the next begins.
  const cut = at(2, list)
  assert.equal(cut.shot.id, 'b')
  assert.equal(cut.start, 2)
  assert.equal(cut.through, 0)
  const mid = at(4, list)
  assert.equal(mid.shot.id, 'b')
  assert.equal(mid.index, 1)
  assert.equal(mid.through, 0.5)
  const late = at(6.5, list)
  assert.equal(late.shot.id, 'c')
  assert.equal(late.start, 6)
  assert.equal(late.through, 0.5)
  // Past the end the last shot stays on its last frame; before the start,
  // the first on its first.
  const over = at(99, list)
  assert.equal(over.shot.id, 'c')
  assert.equal(over.through, 1)
  assert.equal(at(-1, list).through, 0)
  assert.equal(at(-1, list).shot.id, 'a')
  assert.equal(at(1, []), undefined)
})

test('the real film is walked through shot by shot', () => {
  let start = 0
  for (const [i, s] of shots.entries()) {
    const now = at(start + s.seconds / 2)
    assert.equal(now.shot, s)
    assert.equal(now.index, i)
    near(now.through, 0.5, s.id)
    start += s.seconds
  }
  for (let t = 0; t <= length() + 1; t += 0.25) {
    const { through } = at(t)
    assert.ok(through >= 0 && through <= 1, 'at ' + t)
  }
})

test('a move starts and ends slowly', () => {
  assert.equal(ease(0), 0)
  assert.equal(ease(1), 1)
  assert.equal(ease(0.5), 0.5)
  assert.ok(ease(0.1) < 0.1)
  assert.ok(ease(0.9) > 0.9)
  for (let p = 0.05; p <= 1; p += 0.05) assert.ok(ease(p) > ease(p - 0.05))
})

test("a frame never shows past the picture's edge", () => {
  // Zoomed out all the way there is only the middle to look at.
  assert.deepEqual(inside([0.2, 0.9, 1]), [0.5, 0.5, 1])
  // Less than all the way is not a view the picture can fill.
  assert.deepEqual(inside([0.5, 0.5, 0.4]), [0.5, 0.5, 1])
  // At twice the size, a quarter of the picture is spare on each side.
  assert.deepEqual(inside([0, 1, 2]), [0.25, 0.75, 2])
  assert.deepEqual(inside([0.3, 0.6, 2]), [0.3, 0.6, 2])
  assert.deepEqual(inside([0.25, 0.75, 2]), [0.25, 0.75, 2])
  for (const zoom of [1, 1.3, 2, 2.6, 4])
    for (const v of [-1, 0, 0.1, 0.5, 0.9, 1, 2]) {
      const [x, y, z] = inside([v, 1 - v, zoom])
      for (const c of [x, y]) {
        assert.ok(c - 0.5 / z >= -1e-12, `left ${v} ${zoom}`)
        assert.ok(c + 0.5 / z <= 1 + 1e-12, `right ${v} ${zoom}`)
      }
    }
})

test('a screen that crops the picture leaves more room to look along it', () => {
  // The screen takes in half the picture's width: at zoom 1 the view can
  // go a quarter of the way to either side, and up or down not at all.
  assert.deepEqual(inside([0, 0, 1], [0.5, 1]), [0.25, 0.5, 1])
  assert.deepEqual(inside([1, 1, 1], [0.5, 1]), [0.75, 0.5, 1])
  assert.deepEqual(inside([0.3, 0.5, 1], [0.5, 1]), [0.3, 0.5, 1])
  // And further again zoomed in.
  assert.deepEqual(inside([0, 0, 2], [0.5, 1]), [0.125, 0.25, 2])
  const wide = inside([0, 0.5, 2], [0.5, 1])[0],
    whole = inside([0, 0.5, 2])[0]
  assert.ok(wide < whole)
  // The other way about for a wide screen.
  assert.deepEqual(inside([0.5, 0, 1], [1, 0.5]), [0.5, 0.25, 1])
})

test('a still goes from its first frame to its last', () => {
  for (const shown of [[1, 1], [0.5, 1], [1, 0.76]])
    for (const s of shots) {
      same(look(s, 0, shown), inside(s.from, shown), s.id + ' start')
      same(look(s, 1, shown), inside(s.to, shown), s.id + ' end')
      // The zoom only ever goes one way, and the frame stays on the picture.
      const rising = inside(s.to, shown)[2] >= inside(s.from, shown)[2]
      let last = look(s, 0, shown)[2]
      for (let p = 0.05; p <= 1.0001; p += 0.05) {
        const f = look(s, p, shown)
        assert.ok(rising ? f[2] >= last - 1e-12 : f[2] <= last + 1e-12, `${s.id} zoom at ${p}`)
        last = f[2]
        same(f, inside(f, shown), `${s.id} inside at ${p}`)
      }
    }
})

test('a push-in keeps one pace: half way through, the zoom is the geometric mean', () => {
  const shot = { id: 't', name: 't', seconds: 1, file: '', from: [0.5, 0.5, 1], to: [0.5, 0.5, 4] }
  same(look(shot, 0.5), [0.5, 0.5, 2])
  same(look({ ...shot, from: shot.to, to: shot.from }, 0.5), [0.5, 0.5, 2])
})

test("no shot is written with a frame past the picture's edge", () => {
  for (const s of shots) {
    same(inside(s.from), s.from, s.id + ' from')
    same(inside(s.to), s.to, s.id + ' to')
  }
})

test('a frame is a scale and a shift of a centred picture', () => {
  assert.equal(transform([0.5, 0.5, 1]), 'scale(1) translate(0%, 0%)')
  assert.equal(transform([0.25, 0.75, 2]), 'scale(2) translate(25%, -25%)')
  assert.equal(transform([0.4, 0.3, 2.3]), 'scale(2.3) translate(10%, 20%)')
  // Rounded, so the style is short.
  assert.equal(transform([1 / 3, 0.5, 1.23456789]), 'scale(1.2346) translate(16.667%, 0%)')
})

test('a film is told from a still by its name', () => {
  for (const f of ['intro/s1.webm', 'intro/s1.mp4', './intro/S1.MP4', 'a.b.webm']) assert.equal(film(f), true, f)
  for (const f of ['intro/s1.webp', 'intro/s1.jpg', '', 'webm', 'intro/s1.webm.png', 'mp4/s1.webp'])
    assert.equal(film(f), false, f)
})
