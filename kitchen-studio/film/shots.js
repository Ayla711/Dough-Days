// The opening film's cameras. Data and plain maths only (no three.js), so the viewer page, a
// render script or a test can all read it. It adds cameras; it changes no model, material or
// light. Scene metres as in scene.json: X to the right seen from the front of the counter, Y
// toward the back wall, Z up.
//
// The whole film keeps to one line of sight, the game's own (straight in front of the worktop,
// looking down 31 degrees), and moves one way along it:
//   1. The kitchen: from the whole room straight in to the dough.
//   2. The bake: the camera stays on that spot and keeps creeping in while the worktop changes
//      under it, one beat a step: dough, risen dough, the pot, the cut loaf, the plate.
//   3. Your turn: back to the dough, a breath back out, and rest on the game's own picture.
export const fps = 30
export const lead = 0.6 // every shot after the first starts this long before its screen time, under the dissolve
export const tail = 0.6 // and every shot runs on this long under the dissolve to the next

// The game's view of this kitchen (src/kitchen.ts in the game): no perspective, straight in front,
// 31 degrees above level, 0.816 m of the worktop across a 16:9 picture, with the stage centre
// (0, -0.102, 0.9) 57.4% of the way down it. Aiming at a point 3.4 cm up the picture from the stage
// centre puts it there.
const down = 31, up = (0.574 - 0.5) * 0.816 * 9 / 16
export const seat = {
  target: [0, -0.102 + up * Math.sin(down * Math.PI / 180), 0.9 + up * Math.cos(down * Math.PI / 180)],
  az: 0, el: down, width: 0.816,
}
// The viewer's perspective lens (view B's) sees this many metres across for each metre it stands
// away, so `seat.width / spread` is where it frames the worktop as the game does.
export const spread = 2 * Math.tan(14.9 * Math.PI / 180) * 16 / 9
// Until the last shot the camera aims at the stage centre itself, which keeps what lies in front
// of the stage (the bread knife) clear of the caption.
const stage = [0, -0.102, 0.9]
const far = 1.12, close = 0.74 // metres of worktop across the picture as the bake begins and ends
const pot = [-1.824, 0.147, 1.0] // the Dutch oven on the hob

// A camera looks at `target` from `az` degrees round to the right of straight in front and `el`
// degrees above level: `view` through the perspective lens from `dist` metres away, `flat` with no
// perspective and `width` metres across the picture, as the game draws.
const view = (target, az, el, dist) => ({ target, az, el, dist })
const flat = (target, az, el, width) => ({ target, az, el, width })

// Every shot of the finished film, in order. `stage` is the scene state it shows. A `beat` is a
// step of the bake: it has no camera of its own but shares the slow move in along the line, aimed
// at the stage, or at `target` where the step happens elsewhere. `planned` marks a step whose
// stage is not modelled yet: it is left out of the film until it is, and takes its place by
// deleting that word. `rest` is how long the camera stands still at the end of its screen time (the
// dissolve to the next shot takes the last 0.6 s of it). `caption` and `chip`
// are the web player's text, shown here only so that a preview reads like the film; no render
// carries text.
export const film = [
  { id: 's01', name: 'The kitchen', stage: 'knead', screen: 5.0, rest: 0.6,
    from: view([-0.58, -0.1, 1.0], 0, 22, 5.2), to: view(stage, seat.az, seat.el, far / spread),
    caption: 'Dough Days' },
  { id: 's02', name: 'Knead', stage: 'knead', beat: true, screen: 2.0, chip: '01 Knead', caption: 'Knead the dough.' },
  { id: 's03', name: 'Stretch', stage: 'stretch', planned: true, beat: true, screen: 2.0, chip: '02 Stretch', caption: 'Roll it out.' },
  { id: 's04', name: 'Fill', stage: 'fill', planned: true, beat: true, screen: 2.0, chip: '03 Fill', caption: 'Fill it.' },
  { id: 's05', name: 'Fold and roll', stage: 'roll', planned: true, beat: true, screen: 2.0, chip: '04 Fold & roll', caption: 'Fold it and roll it up.' },
  { id: 's06', name: 'Rise', stage: 'rise', beat: true, screen: 2.0, chip: '05 Rise', caption: 'Let it rise.' },
  { id: 's07', name: 'Shape and proof', stage: 'proof', planned: true, beat: true, screen: 2.0, chip: '06 Shape · 07 Proof', caption: 'Shape it and let it proof.' },
  { id: 's08', name: 'Dust and score', stage: 'score', planned: true, beat: true, screen: 2.0, chip: '08 Dust & score', caption: 'Dust it and score it.' },
  // The one step that is not on the worktop: the same line of sight, aimed at the pot on the hob.
  { id: 's09', name: 'Bake', stage: 'knead', beat: true, target: pot, screen: 2.0, chip: '09 Bake', caption: 'Bake it in the pot.' },
  { id: 's10', name: 'Slice', stage: 'slice', beat: true, screen: 2.0, chip: '10 Finish', caption: 'Slice it.' },
  { id: 's11', name: 'Serve', stage: 'serve', beat: true, screen: 2.0, chip: '10 Finish', caption: 'Top it your way.' },
  // Drawn as the game draws, and ends at rest on the game's own picture.
  { id: 's12', name: 'Your turn', stage: 'knead', screen: 3.5, rest: 1.0,
    from: flat(stage, seat.az, seat.el, close), to: flat(seat.target, seat.az, seat.el, seat.width),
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
// distance changes by equal ratios, so that a long way in grows the picture at an even rate. A
// camera with no perspective has a `width` (metres across the picture) and stands well back.
export function pose(shot, time) {
  if (shot.beat) {
    const k = ease((begins(shot) + time - push.from) / (push.to - push.from))
    const target = shot.target || stage
    return { eye: stand(target, seat.az, seat.el, mix(far, close, k) / spread), target }
  }
  const wait = shot === shots[0] ? 0 : lead
  const k = ease((time - wait) / (shot.screen - (shot.rest || 0)))
  const a = shot.from, b = shot.to, target = mix3(a.target, b.target, k)
  const az = mix(a.az, b.az, k), el = mix(a.el, b.el, k)
  if (a.width) return { eye: stand(target, az, el, 5), target, width: a.width * (b.width / a.width) ** k }
  return { eye: stand(target, az, el, a.dist * (b.dist / a.dist) ** k), target }
}

// Where the sun's shadows are worked out: one square for the whole film, wide enough for the room
// and the hob, so that no shadow shifts from one shot to the next.
export const lit = { aim: [-0.2, 0, 1.0], reach: 1.9 }
