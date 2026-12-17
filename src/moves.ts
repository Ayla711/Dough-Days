// Gestures 2.0 for the steps after Knead (tried with ?g2 in the address).
// gesture2.ts reads each hand's pose and whether it has come down on the
// dough; this adds the one more shape those steps need, when a quick move
// of an edge-on hand is a cut, and what a hand does at each step.
// Pure: no DOM and no scene, so all of it is tested.
import type { Hand, Point } from './track.ts'
import type { Pose } from './gesture2.ts'
import type { Step } from './flow.ts'
/** A hand's shape: one of gesture2.ts's poses, or `two`, the first two
 *  fingers held straight together like the back of a spoon. */
export type Grip = Pose | 'two'
// The landmarks come as fractions of a 4:3 picture, depth on the scale of
// its width: distances are measured in units of its height.
const wide = 4 / 3
const span = (a: Point, b: Point) =>
  Math.hypot((a.x - b.x) * wide, a.y - b.y, (a.z - b.z) * wide)
/** How straight a finger is, by its tip's landmark: the distance from its
 *  knuckle to its tip over the length of its bones. 1 is straight, a
 *  finger curled into the palm about 0.4. */
export function straight(h: Hand, tip: number) {
  let bones = 0
  for (let i = tip - 3; i < tip; i++) bones += span(h[i], h[i + 1])
  return span(h[tip - 3], h[tip]) / Math.max(1e-6, bones)
}
/** Thresholds for the two fingers, for tuning against a real webcam; each
 *  is [to enter, to stay], so a hand on the border doesn't flicker. */
export const tune = {
  /** A finger this straight is out; less than `bent`, it is curled away. */
  out: [0.88, 0.8],
  bent: [0.76, 0.86],
  /** The two fingertips together, in hand sizes. */
  together: [0.45, 0.6],
  /** The shape must be seen this long (seconds) before it counts. */
  steady: 0.1,
}
/** The shape of a hand right now, given the pose gesture2.ts read, the
 *  hand's size and whether it showed two fingers a moment ago. */
export function gripOf(h: Hand, pose: Pose, size: number, was = false): Grip {
  // A pinch is a pinch however the rest of the hand is held.
  if (pose === 'pinch') return 'pinch'
  const k = was ? 1 : 0
  const s = [8, 12, 16, 20].map((tip) => straight(h, tip))
  return s[0] > tune.out[k] &&
    s[1] > tune.out[k] &&
    s[2] < tune.bent[k] &&
    s[3] < tune.bent[k] &&
    span(h[8], h[12]) < size * tune.together[k]
    ? 'two'
    : pose
}
/** Reads one hand's shape frame after frame. Two fingers must be seen for
 *  a moment before they count, as a hand passes through all sorts of
 *  shapes on its way from one to another; gesture2.ts has already waited
 *  for its own poses to settle. */
export class Grips {
  now: Grip = 'rest'
  private held = 0
  read(h: Hand, pose: Pose, size: number, dt: number): Grip {
    const seen = gripOf(h, pose, size, this.now === 'two')
    this.held = seen === 'two' ? this.held + dt : 0
    return (this.now = seen === 'two' && this.held < tune.steady ? pose : seen)
  }
}
/** Where two fingers aim, across and down the picture: between their tips. */
export const tips = (h: Hand): [number, number] => [(h[8].x + h[12].x) / 2, (h[8].y + h[12].y) / 2]
/** Tells a slash from a hand that is only held out: a cut is being made
 *  while the hand moves faster than `fast` hand sizes a second, until it
 *  has slowed below `slow` for a moment. `from` is where the hand last
 *  rested, which is where the cut began. */
export class Swipe {
  on = false
  from: [number, number] = [0, 0]
  private last: [number, number] | undefined
  private speed = 0
  private calm = 0
  static fast = 4.5
  static slow = 1.5
  read(x: number, y: number, size: number, dt: number) {
    if (!this.last) this.from = [x, y]
    else {
      const now = Math.hypot((x - this.last[0]) * wide, y - this.last[1]) / (dt * size)
      this.speed += (now - this.speed) * 0.6
    }
    this.last = [x, y]
    if (this.speed < Swipe.slow) {
      this.calm += dt
      if (!this.on) this.from = [x, y]
      else if (this.calm > 0.12) this.on = false
    } else {
      this.calm = 0
      if (this.speed > Swipe.fast) this.on = true
    }
    return this.on
  }
  reset() {
    this.on = false
    this.last = undefined
    this.speed = this.calm = 0
  }
}
/** What a hand can do to the dough in the steps after Knead. */
export type Act =
  | 'press'
  | 'pin'
  | 'pull'
  | 'sprinkle'
  | 'spread'
  | 'fold'
  | 'roll'
  | 'tighten'
  | 'dust'
  | 'slash'
/** The name shown for each while the camera sees it. */
export const actNames: Record<Act, string> = {
  press: 'Press',
  pin: 'Roll the pin',
  pull: 'Pull edge',
  sprinkle: 'Sprinkle',
  spread: 'Spread',
  fold: 'Fold over',
  roll: 'Roll up',
  tighten: 'Tighten',
  dust: 'Sprinkle',
  slash: 'Slash',
}
/** What a hand of this shape does at a step, if anything. An open hand
 *  only ever hovers. `touching` says the hand has come down on the dough
 *  (gesture2.ts); a flat hand, a fist or a loosely curled hand that has
 *  works it. `due` is the move Fold & roll is waiting for; `laid` says the
 *  cut bake's pieces are laid out on the board, `pin` that the rolling pin
 *  is out at Stretch: a fist grips it, wherever the hand is. */
export function act(
  step: Step,
  grip: Grip,
  touching: boolean,
  now: { due?: 'left' | 'right' | 'press' | 'roll'; laid?: boolean; pin?: boolean } = {},
): Act | undefined {
  const pushing = touching && (grip === 'flat' || grip === 'fist' || grip === 'rest'),
    finger = grip === 'two' || grip === 'point'
  if (step === 'stretch' && now.pin)
    return grip === 'fist' ? 'pin' : grip === 'pinch' ? 'pull' : undefined
  if (step === 'stretch') return grip === 'pinch' ? 'pull' : pushing ? 'press' : undefined
  if (step === 'fill') return grip === 'pinch' ? 'sprinkle' : finger ? 'spread' : undefined
  if (step === 'fold') {
    if (now.due === 'left' || now.due === 'right') return grip === 'pinch' ? 'fold' : undefined
    return pushing && now.due ? now.due : undefined
  }
  if (step === 'shape') return pushing ? 'tighten' : undefined
  if (step === 'score') return grip === 'pinch' ? 'dust' : grip === 'blade' ? 'slash' : undefined
  if (step === 'photo') {
    if (now.laid) return finger ? 'spread' : undefined
    return grip === 'blade' ? 'slash' : undefined
  }
  return undefined
}
