// The opening film's cameras: 14 shots, 46.5 s. Data and plain maths only (no three.js), so the
// viewer page, a render script or a test can all read it. It adds cameras; it changes no model,
// material or light. Scene metres as in scene.json: X to the right seen from the front of the
// counter, Y toward the back wall, Z up.
export const fps = 30
export const lead = 0.6 // every shot after the first starts this long before its screen time, under the dissolve
export const tail = 0.6 // and every shot runs on this long under the dissolve to the next

// A camera is one of:
//   persp: looks at `target` from `dist` metres away, `az` degrees round to the right of straight in
//          front, `el` degrees above level. The viewer's perspective camera (view B's lens).
//   eye:   the same lens, placed at `eye` and looking at `target` (for a tracking shot).
//   ortho: the viewer's orthographic camera at the same two angles; `width` is the frame's width
//          in metres at 16:9.
const persp = (target, az, el, dist) => ({ kind: 'persp', target, az, el, dist })
const eye = (at, target) => ({ kind: 'eye', eye: at, target })
const ortho = (target, az, el, width) => ({ kind: 'ortho', target, az, el, width })

// stage: the scene state the shot is of. `standIn` is the existing stage a preview shows while
// that state has not been modelled. `light` is the half-width in metres of the square the sun's
// shadow map covers, where the default (from the frame's width) is too small. `rest` is how long
// the camera stands still at the end. `caption` and `chip` are the web player's text, shown here
// only so that a preview reads like the film; no render carries text.
export const shots = [
  { id: 's01', name: 'Window light', stage: 'knead', at: 0, screen: 3.5, light: 2.7,
    from: persp([0.56, 0.36, 1.74], 3, 6, 1.55), to: persp([0.30, -0.02, 0.95], 3, 24, 2.0),
    caption: 'Dough Days' },
  { id: 's02', name: 'Along the counter', stage: 'knead', at: 3.5, screen: 4.0, light: 1.7,
    from: eye([1.20, -0.60, 1.06], [0.90, 0.12, 0.97]), to: eye([0.42, -0.66, 1.08], [-0.02, -0.02, 0.96]),
    caption: 'A small kitchen and a slow morning.' },
  { id: 's03', name: 'The tools', stage: 'knead', at: 7.5, screen: 3.0,
    from: ortho([0.526, -0.113, 0.946], -14, 35, 1.64), to: ortho([0.66, -0.07, 0.94], -14, 35, 1.36),
    caption: 'Pick up the tools as you go.' },
  { id: 's04', name: 'Knead', stage: 'knead', at: 10.5, screen: 3.0, chip: '01 Knead',
    from: persp([0, -0.102, 0.966], 35, 24, 1.018), to: persp([0, -0.102, 0.966], 35, 24, 0.80),
    caption: 'Knead. Press and pull the dough into shape.' },
  { id: 's05', name: 'Stretch', stage: 'stretch', standIn: 'knead', at: 13.5, screen: 3.0, chip: '02 Stretch',
    from: ortho([0, -0.102, 0.91], 0, 68, 0.80), to: ortho([0, -0.102, 0.91], 8, 68, 0.70),
    caption: 'Stretch. Roll it into a sheet.' },
  { id: 's06', name: 'Fill', stage: 'fill', standIn: 'knead', at: 16.5, screen: 3.0, chip: '03 Fill',
    from: ortho([-0.05, -0.102, 0.91], 12, 50, 0.56), to: ortho([0.05, -0.102, 0.91], 12, 50, 0.56),
    caption: 'Fill. Spread and sprinkle what you like.' },
  { id: 's07', name: 'Fold and roll', stage: 'roll', standIn: 'knead', at: 19.5, screen: 3.0, chip: '04 Fold & roll',
    from: persp([0, -0.102, 0.94], 62, 14, 0.75), to: persp([0, -0.102, 0.94], 47, 14, 0.75),
    caption: 'Fold and roll. Fold it like a letter, then roll it up.' },
  { id: 's08', name: 'Rise', stage: 'rise', at: 22.5, screen: 3.0, chip: '05 Rise',
    from: ortho([0, -0.102, 0.95], 20, 23, 0.66), to: ortho([0, -0.102, 0.95], 20, 23, 0.53),
    caption: 'Rise. Let it rest.' },
  { id: 's09', name: 'Shape and proof', stage: 'proof', standIn: 'rise', at: 25.5, screen: 3.0, chip: '06 Shape · 07 Proof',
    from: ortho([0, -0.102, 0.94], -18, 38, 0.60), to: ortho([0, -0.102, 0.94], -5, 38, 0.54),
    caption: 'Shape and proof. Draw it tight, then rest it in the basket.' },
  { id: 's10', name: 'Dust and score', stage: 'score', standIn: 'knead', at: 28.5, screen: 3.0, chip: '08 Dust & score',
    from: ortho([0, -0.102, 0.95], 8, 58, 0.58), to: ortho([0, -0.102, 0.95], 8, 58, 0.50),
    caption: 'Dust and score. Flour it and cut the top.' },
  // The Dutch oven on the hob, lid off, the baked loaf inside. The stand-in is the pot as it is,
  // with the viewer's own lid switch: open and empty.
  { id: 's11', name: 'Bake', stage: 'bake', standIn: 'knead', lidOff: true, at: 31.5, screen: 3.5, chip: '09 Bake',
    from: ortho([-1.824, 0.147, 1.00], 20, 31, 0.86), to: ortho([-1.80, 0.13, 1.02], 12, 44, 0.68),
    caption: 'Bake. Watch it rise and brown.' },
  { id: 's12', name: 'Slice', stage: 'slice', at: 35.0, screen: 3.5, chip: '10 Finish',
    from: ortho([-0.04, -0.14, 0.91], 18, 46, 1.05), to: ortho([0, -0.09, 0.98], 13, 32, 0.50),
    caption: 'Slice. Pick up the bread knife.' },
  { id: 's13', name: 'Top and serve', stage: 'serve', at: 38.5, screen: 3.5, chip: '10 Finish',
    from: ortho([0.526, -0.113, 0.946], -14, 35, 1.64), to: ortho([0, -0.102, 0.93], 18, 46, 0.56),
    caption: 'Top it. Pick up the butter knife.' },
  // Ends where the game's own camera looks: front on, 31 degrees down, the dough 32% of the width.
  { id: 's14', name: 'Your turn', stage: 'knead', at: 42.0, screen: 4.5, rest: 1.0,
    from: ortho([0, -0.102, 0.94], 35, 24, 0.62), to: ortho([0, -0.102, 0.926], 0, 31, 0.79),
    caption: 'Your turn. Use the mouse, or turn on the camera and bake with your hands.' },
]

export const total = shots[shots.length - 1].at + shots[shots.length - 1].screen

// How long a shot's own film is, in seconds: its screen time, the lead-in and the tail.
export function length(shot) {
  return shot.screen + (shot === shots[0] ? 0 : lead) + tail
}

// When a shot's film starts, in the whole film's time.
export function begins(shot) {
  return shot === shots[0] ? 0 : shot.at - lead
}

export function frames(shot) {
  return Math.round(length(shot) * fps)
}

const rad = Math.PI / 180
const mix = (a, b, k) => a + (b - a) * k
const mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]

// Where a camera at `target` stands for two angles and a distance.
export function stand(target, az, el, dist) {
  return [
    target[0] + dist * Math.sin(az * rad) * Math.cos(el * rad),
    target[1] - dist * Math.cos(az * rad) * Math.cos(el * rad),
    target[2] + dist * Math.sin(el * rad),
  ]
}

// The camera `time` seconds into a shot's film: every number eases in and out from start to end,
// and stays at the end for the shot's `rest`.
export function pose(shot, time) {
  const run = length(shot) - (shot.rest || 0)
  const x = Math.min(1, Math.max(0, time / run))
  const k = x * x * (3 - 2 * x)
  const a = shot.from, b = shot.to
  const target = mix3(a.target, b.target, k)
  if (a.kind === 'eye') return { persp: true, eye: mix3(a.eye, b.eye, k), target }
  const az = mix(a.az, b.az, k), el = mix(a.el, b.el, k)
  if (a.kind === 'persp') return { persp: true, eye: stand(target, az, el, mix(a.dist, b.dist, k)), target }
  return { persp: false, eye: stand(target, az, el, 5), target, width: mix(a.width, b.width, k) }
}

// The middle of what a shot looks at and the half-width its shadows must cover.
export function lit(shot) {
  const a = shot.from, b = shot.to
  const reach = shot.light || (a.kind === 'ortho' ? Math.max(0.86, Math.max(a.width, b.width) * 0.95) : 1.15)
  return { aim: mix3(a.target, b.target, 0.5), reach }
}
