import { test } from 'node:test'
import assert from 'node:assert/strict'
import { straight, gripOf, Grips, tips, tune, Swipe, act, actNames } from '../src/moves.ts'
import { Gesture2 } from '../src/gesture2.ts'

// A hand built in its own space (x across the palm, y from the wrist toward
// the fingertips, z out of the palm), turned and put in a 4:3 picture.
// fingers: which of index, middle, ring, pinky are straight; the rest curl
// into the palm. close: the first two fingertips held together.
// tilt: turned about the picture's x axis, so 90 puts the palm down.
// roll: turned about the picture's upright axis, so 90 puts it on its edge.
function hand({ fingers = [true, true, true, true], close = false, tilt = 0, roll = 0, at = [0.5, 0.6], size = 1 } = {}) {
  const pts = new Array(21)
  pts[0] = [0, 0, 0]
  const thumb = [[-0.03, 0.03, 0], [-0.06, 0.06, 0], [-0.08, 0.09, 0], [-0.1, 0.12, 0]]
  thumb.forEach((p, i) => (pts[1 + i] = p))
  ;[5, 9, 13, 17].forEach((m, f) => {
    const x = -0.045 + f * 0.03
    pts[m] = [x, 0.12, 0]
    // Each bone of a curled finger turns 80 degrees further into the palm.
    let y = 0.12,
      z = 0,
      a = 0
    const lean = close && f < 2 ? (f ? -1 : 1) * 0.012 : 0
    ;[0.05, 0.03, 0.025].forEach((bone, k) => {
      if (!fingers[f]) a += (80 * Math.PI) / 180
      y += bone * Math.cos(a)
      z += bone * Math.sin(a)
      pts[m + 1 + k] = [x + lean * (k + 1) * (fingers[f] ? 1 : 0), y, z]
    })
  })
  const t = (tilt * Math.PI) / 180,
    r = (roll * Math.PI) / 180
  return pts.map(([x, y, z]) => {
    // Up the hand is up the picture, which is toward smaller y.
    let px = x * size,
      py = -y * size,
      pz = -z * size
    ;[py, pz] = [py * Math.cos(t) - pz * Math.sin(t), py * Math.sin(t) + pz * Math.cos(t)]
    ;[px, pz] = [px * Math.cos(r) + pz * Math.sin(r), -px * Math.sin(r) + pz * Math.cos(r)]
    return { x: at[0] + (px * 3) / 4, y: at[1] + py, z: (pz * 3) / 4 }
  })
}
const near = (a, b, by = 0.02) => Math.abs(a - b) <= by
const two = { fingers: [true, true, false, false], close: true }
// The hand's size as gesture2.ts measures it.
const size = (h) => new Gesture2().read(h, 0).size

test('a finger is straight or curled whichever way the hand is turned', () => {
  for (const turned of [{}, { tilt: 90 }, { roll: 90 }, { tilt: 40, roll: 30 }]) {
    const h = hand({ fingers: [true, false, true, false], ...turned })
    assert.ok(straight(h, 8) > 0.97)
    assert.ok(straight(h, 16) > 0.97)
    assert.ok(straight(h, 12) < 0.6)
    assert.ok(straight(h, 20) < 0.6)
  }
})

test('reads two straight fingers held together, turned any way', () => {
  for (const turned of [{}, { tilt: 70 }, { tilt: 30, roll: 40 }]) {
    const h = hand({ ...two, ...turned })
    assert.equal(gripOf(h, 'rest', size(h)), 'two')
  }
})

test('every other hand keeps the pose it was read as', () => {
  const open = hand()
  for (const pose of ['open', 'flat', 'blade', 'rest']) assert.equal(gripOf(open, pose, size(open)), pose)
  const fist = hand({ fingers: [false, false, false, false] })
  assert.equal(gripOf(fist, 'fist', size(fist)), 'fist')
  const point = hand({ fingers: [true, false, false, false] })
  assert.equal(gripOf(point, 'point', size(point)), 'point')
  // A pinch is a pinch even with two fingers out.
  const h = hand(two)
  assert.equal(gripOf(h, 'pinch', size(h)), 'pinch')
})

test('two fingers apart are not the spoon', () => {
  const apart = hand({ fingers: [true, true, false, false] })
  // Spread the two tips well apart.
  apart[8].x -= 0.03
  apart[12].x += 0.03
  assert.equal(gripOf(apart, 'rest', size(apart)), 'rest')
})

test('two fingers are easier to keep than to take up', () => {
  // The tips a little too far apart to start, near enough to carry on:
  // the same hand measured against a smaller hand size.
  const h = hand(two)
  const apart = Math.hypot(((h[8].x - h[12].x) * 4) / 3, h[8].y - h[12].y, ((h[8].z - h[12].z) * 4) / 3)
  const small = apart / ((tune.together[0] + tune.together[1]) / 2)
  assert.equal(gripOf(h, 'rest', small), 'rest')
  assert.equal(gripOf(h, 'rest', small, true), 'two')
})

test('two fingers must last a moment before they count', () => {
  const g = new Grips(),
    h = hand(two),
    open = hand()
  assert.equal(g.read(open, 'open', size(open), 0.033), 'open')
  // Passing through for two frames on the way to something else.
  assert.equal(g.read(h, 'rest', size(h), 0.033), 'rest')
  assert.equal(g.read(h, 'rest', size(h), 0.033), 'rest')
  assert.equal(g.read(open, 'open', size(open), 0.033), 'open')
  // Held, they count; and a pose counts at once.
  let grip
  for (let i = 0; i < 4; i++) grip = g.read(h, 'rest', size(h), 0.033)
  assert.equal(grip, 'two')
  assert.equal(g.read(open, 'flat', size(open), 0.033), 'flat')
  assert.equal(g.read(h, 'rest', size(h), 0.033), 'rest')
})

test('two fingers aim between their tips', () => {
  const h = hand(two)
  assert.deepEqual(tips(h), [(h[8].x + h[12].x) / 2, (h[8].y + h[12].y) / 2])
})

test('the core reads the made-up hands as the poses the steps build on', () => {
  // The same hands drive the walk-through of the steps in a browser.
  const settle = (h) => {
    const g = new Gesture2()
    let r
    for (let t = 0; t <= 300; t += 33) r = g.read(h, t)
    return r.pose
  }
  assert.equal(settle(hand()), 'open')
  assert.equal(settle(hand({ tilt: 72 })), 'flat')
  assert.equal(settle(hand({ roll: 78 })), 'blade')
  assert.equal(settle(hand({ fingers: [false, false, false, false] })), 'fist')
  assert.equal(settle(hand({ ...two, tilt: 25 })), 'rest')
})

// Moves a Swipe's hand across the picture at a speed in hand sizes a second.
function sweep(swipe, from, speed, seconds, size = 0.15, dt = 1 / 30) {
  let x = from,
    on = false
  for (let t = 0; t < seconds; t += dt) {
    x += (speed * size * dt * 3) / 4
    on = swipe.read(x, 0.5, size, dt)
  }
  return [on, x]
}

test('a quick move of the hand is a slash, a slow one is not', () => {
  const slow = new Swipe()
  assert.equal(sweep(slow, 0.2, 1, 1)[0], false)
  assert.equal(sweep(new Swipe(), 0.2, 3, 1)[0], false)
  assert.equal(sweep(new Swipe(), 0.2, 8, 0.4)[0], true)
})

test('a slash begins where the hand was resting and ends when it stops', () => {
  const swipe = new Swipe()
  const [, rest] = sweep(swipe, 0.2, 0, 0.3)
  const [on, x] = sweep(swipe, rest, 8, 0.3)
  assert.equal(on, true)
  assert.ok(near(swipe.from[0], 0.2, 0.03))
  // Slowing for an instant does not end it; stopping does.
  assert.equal(sweep(swipe, x, 2.5, 0.2)[0], true)
  assert.equal(sweep(swipe, x, 0, 0.1)[0], true)
  const [off, stopped] = sweep(swipe, x, 0, 0.4)
  assert.equal(off, false)
  assert.ok(near(swipe.from[0], stopped, 1e-6))
})

test('a reset slash forgets its speed', () => {
  const swipe = new Swipe()
  sweep(swipe, 0.2, 8, 0.3)
  swipe.reset()
  assert.equal(swipe.on, false)
  assert.equal(swipe.read(0.8, 0.5, 0.15, 1 / 30), false)
})

test('an open hand only hovers at every step', () => {
  for (const step of ['stretch', 'fill', 'fold', 'shape', 'score', 'photo'])
    for (const grip of ['open'])
      for (const touching of [false, true])
        for (const due of ['left', 'press', 'roll'])
          for (const laid of [false, true]) assert.equal(act(step, grip, touching, { due, laid }), undefined)
})

test('a flat, curled or closed hand works only once it has come down on the dough', () => {
  for (const grip of ['flat', 'fist', 'rest']) {
    assert.equal(act('stretch', grip, false), undefined)
    assert.equal(act('stretch', grip, true), 'press')
    assert.equal(act('shape', grip, false), undefined)
    assert.equal(act('shape', grip, true), 'tighten')
    assert.equal(act('fold', grip, true, { due: 'press' }), 'press')
    assert.equal(act('fold', grip, true, { due: 'roll' }), 'roll')
    assert.equal(act('fold', grip, false, { due: 'roll' }), undefined)
    // Folding a third over takes a pinch, and a finished roll takes nothing.
    assert.equal(act('fold', grip, true, { due: 'left' }), undefined)
    assert.equal(act('fold', grip, true, {}), undefined)
  }
})

test('each step gives each shape one meaning', () => {
  assert.equal(act('stretch', 'pinch', false), 'pull')
  assert.equal(act('fill', 'pinch', false), 'sprinkle')
  assert.equal(act('fill', 'two', false), 'spread')
  assert.equal(act('fill', 'point', false), 'spread')
  assert.equal(act('fold', 'pinch', false, { due: 'left' }), 'fold')
  assert.equal(act('fold', 'pinch', false, { due: 'right' }), 'fold')
  assert.equal(act('fold', 'pinch', false, { due: 'press' }), undefined)
  assert.equal(act('score', 'pinch', false), 'dust')
  assert.equal(act('score', 'blade', false), 'slash')
  assert.equal(act('photo', 'blade', false, { laid: false }), 'slash')
  assert.equal(act('photo', 'blade', false, { laid: true }), undefined)
  assert.equal(act('photo', 'two', false, { laid: true }), 'spread')
  assert.equal(act('photo', 'two', false, { laid: false }), undefined)
  // Knead keeps its own gestures, and the timed steps take none.
  for (const step of ['knead', 'rise', 'proof', 'bake'])
    for (const grip of ['pinch', 'flat', 'blade', 'two', 'fist', 'point'])
      assert.equal(act(step, grip, true), undefined)
})

test('with the rolling pin out a fist grips it, and a pinch still pulls', () => {
  for (const touching of [false, true]) {
    assert.equal(act('stretch', 'fist', touching, { pin: true }), 'pin')
    assert.equal(act('stretch', 'pinch', touching, { pin: true }), 'pull')
    // An open or a flat hand leaves the pin where it lies.
    for (const grip of ['open', 'flat', 'rest', 'point', 'two', 'blade'])
      assert.equal(act('stretch', grip, touching, { pin: true }), undefined)
  }
  // The pin is only out at Stretch.
  assert.equal(act('shape', 'fist', true, { pin: true }), 'tighten')
})

test('every move has a name to show', () => {
  for (const name of ['press', 'pin', 'pull', 'sprinkle', 'spread', 'fold', 'roll', 'tighten', 'dust', 'slash'])
    assert.ok(actNames[name].length > 2)
})
