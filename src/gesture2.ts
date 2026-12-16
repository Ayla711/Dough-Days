import { length, type Hand, type Point } from './track.ts'
/** Gesture 2.0 (tried with ?g2): what one hand is doing, read so that a hand
 *  only works the dough once it comes down on it.
 *
 *  The camera sits above the screen and faces the player, so a hand moving
 *  down in its picture is a hand moving down toward the table. An open hand
 *  held up to the camera hovers: it moves the cursor and nothing else. A hand
 *  in any other pose that comes down quickly has `plunged`: where it aims stays put (far and
 *  near are held) and how far it has come down is its `drop`. A plunge that
 *  stops short is a `dip`, a tap. */
export type Pose = 'open' | 'flat' | 'blade' | 'fist' | 'pinch' | 'point' | 'rest'
export type Reading = {
  /** The hand's shape, held steady: it changes only after `tune.settle` ms. */
  pose: Pose
  /** Where the hand is in the mirrored camera picture, 0 to 1: between the
   *  tips of a pinch, at the tip of a pointing finger, else mid palm. */
  x: number
  y: number
  /** Where it aims on the table: x follows the hand, y is held from where a
   *  plunge began, since from there on down means lower, not nearer. */
  aim: { x: number; y: number }
  /** The hand has come down fast and has not come back up yet. */
  plunged: boolean
  /** How far it has come down in this plunge, in hand sizes; 0 hovering. */
  drop: number
  /** It is on the dough: a pinch always, any other pose once its plunge is
   *  deeper than `tune.touch`. */
  touching: boolean
  /** A plunge just stopped short, a tap: its length in hand sizes, for this
   *  one reading; 0 otherwise. */
  dip: number
  /** How far the hand has come up since it took this pose, in hand sizes. */
  rise: number
  /** 1 hovering, 0 touching: for the cursor's shadow. */
  height: number
  /** Unit normal of the palm in the picture's axes (x right, y down, z away
   *  from the camera). Out of the palm when the tracker says which hand it
   *  is (`sided`); otherwise either way. */
  normal: Point
  sided: boolean
  /** The palm's width and length averaged, as a share of the picture's height. */
  size: number
  /** The hand is out of sight: this is its last reading, kept for up to
   *  `tune.hold` ms. */
  lost: boolean
}
/** Every threshold in one place, for tuning against a real webcam. Times in
 *  ms; lengths in hand sizes; pairs are [to enter, to leave]. */
export const tune = {
  /** A pose must be seen this long before the hand takes it. */
  settle: 120,
  /** A hand out of sight keeps its state this long, then lets go. */
  hold: 300,
  /** A finger is straight when its tip is this much farther from the wrist
   *  than its middle knuckle. */
  straight: [1.2, 1.08],
  /** Thumb tip to index tip. */
  pinch: [0.31, 0.48],
  /** A fist: no finger straight and the index tip this near the wrist. */
  fist: [1.18, 1.32],
  /** An open hand: the thumb tip this far from the little finger's knuckle. */
  thumb: [1.1, 0.95],
  /** Palm facing down (or up): this much of its normal is vertical. */
  flat: [0.55, 0.4],
  /** Hand edge-on, like a blade: this much of its normal is sideways. */
  blade: [0.62, 0.47],
  /** A plunge starts when the hand comes down this fast (sizes a second,
   *  measured over `span` ms) ... */
  speed: 1.2,
  span: 90,
  /** ... touches at this depth, and lets go below the second. */
  touch: [0.12, 0.05],
  /** It also ends once the hand is back up by this share of its depth. */
  back: 0.4,
  /** A dip is a plunge between these lengths that slows to `rest` (sizes a
   *  second) within `quick` ms. */
  dip: [0.14, 0.9],
  rest: 0.45,
  quick: 600,
}
const wide = 4 / 3
const span = (a: Point, b: Point) =>
  Math.hypot((a.x - b.x) * wide, a.y - b.y, (a.z - b.z) * wide)
const gate = (value: number, on: boolean, [enter, leave]: number[]) =>
  enter > leave ? value > (on ? leave : enter) : value < (on ? leave : enter)
/** The palm's normal: across the knuckles of the index and little fingers. */
export function palm(h: Hand): Point {
  const u = [(h[5].x - h[0].x) * wide, h[5].y - h[0].y, (h[5].z - h[0].z) * wide],
    v = [(h[17].x - h[0].x) * wide, h[17].y - h[0].y, (h[17].z - h[0].z) * wide]
  // In the mirrored picture this cross product comes out of a left palm.
  const turn = h.side === 'right' ? -1 : 1
  const n = [
    (u[1] * v[2] - u[2] * v[1]) * turn,
    (u[2] * v[0] - u[0] * v[2]) * turn,
    (u[0] * v[1] - u[1] * v[0]) * turn,
  ]
  const l = Math.hypot(n[0], n[1], n[2]) || 1
  return { x: n[0] / l, y: n[1] / l, z: n[2] / l }
}
/** Which way the palm faces, when the tracker says which hand it is. */
export function facing(r: Reading) {
  const { x, y, z } = r.normal
  if (!r.sided) return undefined
  return Math.abs(y) >= Math.abs(z) && Math.abs(y) >= Math.abs(x)
    ? y > 0
      ? 'down'
      : 'up'
    : Math.abs(x) > Math.abs(z)
      ? 'side'
      : z < 0
        ? 'camera'
        : 'away'
}
/** The gesture's name, for the label that says what the game sees. */
export function label(r: Reading) {
  const down = r.touching && r.pose !== 'pinch'
  return {
    open: 'Hover',
    flat: down ? 'Press' : 'Palm down',
    blade: 'Edge',
    fist: down ? 'Punch' : 'Fist',
    pinch: r.rise > 0.15 ? 'Pinch & lift' : 'Pinch',
    point: down ? 'Poke' : 'Point',
    rest: 'Hand',
  }[r.pose]
}
export class Gesture2 {
  pose: Pose = 'rest'
  private pending: Pose = 'rest'
  private since = 0
  private straight = [false, false, false, false]
  private thumb = false
  /** Where the hand was, lately: [time, y]. */
  private trail: [number, number][] = []
  private began = 0
  private from = 0
  private low = 0
  private start = 0
  private plunged = false
  private touching = false
  private dipped = false
  private last?: Reading
  private seen = 0
  /** Reads one hand at time `t` (ms). With no hand it gives the last
   *  reading again, marked lost, until `tune.hold` has passed. */
  read(h: Hand | undefined, t: number): Reading | undefined {
    if (!h) {
      if (this.last && t - this.seen <= tune.hold)
        return (this.last = { ...this.last, lost: true, dip: 0 })
      this.reset()
      this.pose = this.pending = 'rest'
      this.last = undefined
      return undefined
    }
    if (!this.last) this.since = t
    this.seen = t
    const size = Math.max(0.01, (span(h[0], h[9]) + span(h[5], h[17])) / 2)
    const normal = palm(h)
    this.straight = [8, 12, 16, 20].map((i, k) =>
      gate(span(h[i], h[0]) / span(h[i - 2], h[0]), this.straight[k], tune.straight),
    )
    const fingers = this.straight.filter(Boolean).length
    this.thumb = gate(span(h[4], h[17]) / size, this.thumb, tune.thumb)
    const now = this.pose
    const next: Pose =
      fingers === 0 && gate(span(h[8], h[0]) / size, now === 'fist', tune.fist)
        ? 'fist'
        : gate(length(h[4], h[8]) / size, now === 'pinch', tune.pinch)
          ? 'pinch'
          : fingers === 4 && gate(Math.abs(normal.y), now === 'flat', tune.flat)
            ? 'flat'
            : fingers === 4 && gate(Math.abs(normal.x), now === 'blade', tune.blade)
              ? 'blade'
              : fingers === 4 && this.thumb
                ? 'open'
                : fingers === 1 && this.straight[0]
                  ? 'point'
                  : 'rest'
    if (this.pending !== next) {
      this.pending = next
      this.since = t
    }
    const changed = this.pose !== next && t - this.since >= tune.settle
    if (changed) this.pose = next
    const [a, b] = this.pose === 'pinch' ? [4, 8] : this.pose === 'point' ? [8, 8] : [0, 9]
    const x = (h[a].x + h[b].x) / 2,
      y = (h[a].y + h[b].y) / 2
    if (changed || !this.last) {
      this.reset()
      this.began = y
    }
    // The plunge: a fast move down holds the aim and counts as depth.
    this.trail.push([t, y])
    while (this.trail.length > 2 && t - this.trail[1][0] >= tune.span) this.trail.shift()
    const [t0, y0] = this.trail[0]
    const speed = t > t0 ? ((y - y0) * 1000) / (t - t0) / size : 0
    let dip = 0
    // An open hand held up to the camera never comes down on anything.
    if (this.pose === 'open') this.plunged = this.touching = false
    else if (!this.plunged && speed > tune.speed) {
      this.plunged = true
      this.dipped = false
      this.from = this.low = y0
      this.start = t0
    }
    if (this.plunged) {
      this.low = Math.max(this.low, y)
      const depth = (this.low - this.from) / size,
        drop = (y - this.from) / size
      this.touching = gate(drop, this.touching, tune.touch)
      // Whether it has stopped is read from the last frame alone, so a tap
      // shows as soon as it lands.
      const [t1, y1] = this.trail.at(-2) ?? this.trail[0]
      const slow = t > t1 && ((y - y1) * 1000) / (t - t1) / size < tune.rest
      if (
        !this.dipped &&
        slow &&
        t - this.start <= tune.quick &&
        depth >= tune.dip[0] &&
        depth <= tune.dip[1]
      )
        dip = depth
      if (slow || t - this.start > tune.quick) this.dipped = true
      // It ends when the hand comes back up, or stalls before it touches.
      if (depth - drop > Math.max(0.06, depth * tune.back) || (slow && !this.touching)) {
        this.plunged = this.touching = false
        this.trail = [[t, y]]
      }
    }
    const drop = this.plunged ? Math.max(0, (y - this.from) / size) : 0
    const touching = this.pose === 'pinch' || this.touching
    return (this.last = {
      pose: this.pose,
      x,
      y,
      aim: { x, y: this.plunged ? this.from : y },
      plunged: this.plunged,
      drop,
      touching,
      dip,
      rise: Math.max(0, (this.began - y) / size),
      height: touching ? 0 : 1 - Math.min(1, drop / tune.touch[0]),
      normal,
      sided: !!h.side,
      size,
      lost: false,
    })
  }
  private reset() {
    this.trail = []
    this.plunged = this.touching = this.dipped = false
  }
}
