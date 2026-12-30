// The opening film's cameras. Data and plain maths only (no three.js), so the viewer page, a
// render script or a test can all read it. It adds cameras; it changes no model, material or
// light. Scene metres as in scene.json: X to the right seen from the front of the counter, Y
// toward the back wall, Z up.
//
// The whole film keeps to one line of sight, the kitchen's own view B, which is also the view the
// game opens on, and moves one way along it:
//   1. The kitchen: from the whole room straight in to the dough.
//   2. The bake: the camera stays on that spot and keeps creeping in while the dough changes under
//      it, one beat a state: the ball, kneaded, pressed, rolled out, folded, rolled up, risen,
//      shaped. Then the pot on the hob and the cut loaf, and the kitchen's own finished view (C)
//      for the plate.
//   3. Your turn: back to the fresh dough, a breath back out, and rest on the game's opening picture.
export const fps = 30
export const lead = 0.6 // every shot after the first starts this long before its screen time, under the dissolve
export const tail = 0.6 // and every shot runs on this long under the dissolve to the next

// The view the game opens on at Knead ("From the side" in the game's src/shot.ts), which is the
// kitchen's view B: 35 degrees round to the right of straight in front, 24 degrees above level,
// 1.018 m from a point 6.6 cm above the stage centre, through a lens 30 degrees tall. The film
// ends on it. If the game's view changes, change `seat` and `lens`.
export const seat = { target: [0, -0.102, 0.966], az: 35, el: 24, dist: 1.018 }
export const lens = 30
// Until its last move the film looks along the same line at the stage centre itself, on the
// worktop, so that what lies there sits clear of the caption.
export const line = { target: [0, -0.102, 0.9], az: seat.az, el: seat.el }
const far = 1.25, close = 0.92 // how far the camera stands along that line as the bake begins and ends
const pot = [-1.824, 0.147, 1.0] // the Dutch oven on the hob
// The finished plate, seen from the angles of the kitchen's view C, which was made for it (41
// degrees round, 34 above level). C is a 3:2 picture from 0.685 m; this stands a little further
// back and aims a little nearer, so that a 16:9 picture holds the plate clear of the caption.
const plate = { target: [0.45, -0.2, 0.915], az: 41, el: 34, dist: 0.76 }

// A camera looks at `target` from `dist` metres away, `az` degrees round to the right of straight
// in front and `el` degrees above level, through the game's lens.
const view = (target, az, el, dist) => ({ target, az, el, dist })

// Every shot of the finished film, in order. `stage` is the scene state it shows. A `beat` is a
// state of the bake: it has no camera of its own but shares the slow move in along the line, aimed
// at the stage, or at `target` where the step happens elsewhere. The states of one step share its
// chip and caption. `planned` marks a step whose stage is not modelled yet: it is left out of the
// film until it is, and takes its place by deleting that word. `rest` is how long the camera
// stands still at the end of its screen time (the dissolve to the next shot takes the last 0.6 s
// of it). `caption` and `chip` are the web player's text, shown here only so that a preview reads
// like the film; no render carries text.
const knead = { chip: '01 Knead', caption: 'Knead the dough.' }
const stretch = { chip: '02 Stretch', caption: 'Roll it out.' }
const fold = { chip: '04 Fold & roll', caption: 'Fold it and roll it up.' }
const shape = { chip: '06 Shape', caption: 'Shape it, round or long.' }
const beat = (id, name, stage, screen, text, more) => ({ id, name, stage, beat: true, screen, ...text, ...more })
export const film = [
  { id: 's01', name: 'The kitchen', stage: 'fresh', screen: 4.5, rest: 0.6,
    from: view([-0.55, -0.1, 1.0], 30, 19, 5.0), to: view(line.target, line.az, line.el, far),
    caption: 'Dough Days' },
  beat('s02', 'Knead: the ball', 'fresh', 1.5, knead),
  beat('s03', 'Knead: turned', 'knead', 1.5, knead),
  beat('s04', 'Knead: pressed', 'press', 1.5, knead),
  beat('s05', 'Stretch: half rolled', 'rolling', 1.5, stretch),
  beat('s06', 'Stretch: the sheet', 'sheet', 1.5, stretch),
  beat('s07', 'Fill', 'fill', 2.0, { chip: '03 Fill', caption: 'Fill it.' }, { planned: true }),
  beat('s08', 'Fold', 'fold', 1.5, fold),
  beat('s09', 'Roll up', 'roll', 1.5, fold),
  beat('s10', 'Rise', 'rise', 2.0, { chip: '05 Rise', caption: 'Let it rise.' }),
  beat('s11', 'Shape: round', 'round', 1.5, shape),
  beat('s12', 'Shape: long', 'oval', 1.5, shape),
  beat('s13', 'Proof', 'proof', 2.0, { chip: '07 Proof', caption: 'Let it proof.' }, { planned: true }),
  beat('s14', 'Dust and score', 'score', 2.0, { chip: '08 Dust & score', caption: 'Dust it and score it.' }, { planned: true }),
  // The one step that is not on the worktop: the same line of sight, aimed at the pot on the hob.
  beat('s15', 'Bake', 'round', 2.0, { chip: '09 Bake', caption: 'Bake it in the pot.' }, { target: pot }),
  beat('s16', 'Slice', 'slice', 2.0, { chip: '10 Finish', caption: 'Slice it.' }),
  // The finished plate stands to the right of the stage, and the kitchen has a view made for it.
  { id: 's17', name: 'Serve', stage: 'serve', screen: 2.5, rest: 0.6,
    from: view(plate.target, plate.az, plate.el, plate.dist * 1.12), to: view(plate.target, plate.az, plate.el, plate.dist),
    chip: '10 Finish', caption: 'Top it your way.' },
  // Ends at rest on the game's opening picture.
  { id: 's18', name: 'Your turn', stage: 'fresh', screen: 3.5, rest: 1.0,
    from: view(line.target, line.az, line.el, close), to: view(seat.target, seat.az, seat.el, seat.dist),
    caption: 'Your turn.' },
]

// The film as it plays now: the shots whose stages exist, each with the time it comes on screen.
export const shots = film.filter(s => !s.planned)
shots.reduce((at, s) => (s.at = at) + s.screen, 0)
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
const ease = x => (x = Math.min(1, Math.max(0, x))) * x * (3 - 2 * x)

// Where a camera at `target` stands for two angles and a distance.
export function stand(target, az, el, dist) {
  return [
    target[0] + dist * Math.sin(az * rad) * Math.cos(el * rad),
    target[1] - dist * Math.cos(az * rad) * Math.cos(el * rad),
    target[2] + dist * Math.sin(el * rad),
  ]
}

// The beats' one move runs from the first beat's coming on screen until the last one begins to
// dissolve away.
const beats = shots.filter(s => s.beat)
const push = { from: beats[0].at, to: beats[beats.length - 1].at + beats[beats.length - 1].screen - lead }

// The camera `time` seconds into a shot's film. A beat is somewhere along the bake's one move, by
// the whole film's time, so two beats under a dissolve stand in the same place. Any other shot
// waits out its lead-in, eases in and out from its start to its end over its screen time, and
// stays at the end for its `rest` and its tail, so it too stands still under a dissolve. Its
// distance changes by equal ratios, so that a long way in grows the picture at an even rate.
export function pose(shot, time) {
  if (shot.beat) {
    const k = ease((begins(shot) + time - push.from) / (push.to - push.from))
    const target = shot.target || line.target
    return { eye: stand(target, line.az, line.el, mix(far, close, k)), target }
  }
  const wait = shot === shots[0] ? 0 : lead
  const k = ease((time - wait) / (shot.screen - (shot.rest || 0)))
  const a = shot.from, b = shot.to, target = mix3(a.target, b.target, k)
  return { eye: stand(target, mix(a.az, b.az, k), mix(a.el, b.el, k), a.dist * (b.dist / a.dist) ** k), target }
}

// Where the sun's shadows are worked out: one square for the whole film, wide enough for the room
// and the hob, so that no shadow shifts from one shot to the next.
export const lit = { aim: [-0.2, 0, 1.0], reach: 1.9 }
