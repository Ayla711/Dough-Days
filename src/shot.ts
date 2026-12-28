// Where the player looks from. The kitchen is seen in one of three ways:
// from the side, a little above the worktop, the kitchen behind the dough
// (the scene's own favourite view, and the one made to look best);
// standing at the worktop, as a person there sees it; and with the head
// down over the work. A `Shot` is one stance in the kitchen scene's own
// metres (x to the right, y up from the floor, z toward the player; the
// worktop is 0.9 m high and its front edge is at z 0.406): where the eyes
// are, the point they look at, and how much they take in.
export type Shot = {
  eye: readonly [number, number, number]
  look: readonly [number, number, number]
  /** The angle seen from top to bottom of a wide window, in degrees. */
  lens: number
}
type P3 = readonly [number, number, number]

export const views = ['side', 'stand', 'work'] as const
export type View = (typeof views)[number]
export const viewName: Record<View, string> = { side: 'From the side', stand: 'Standing', work: 'Head down' }

/** What the player is looking at: the dough on the worktop, a sheet of it
 *  rolled out, the bowl it rises in, the basket it proofs in, or the pot. */
export type Subject = 'dough' | 'sheet' | 'bowl' | 'basket' | 'pot'

/** Eyes at `eye` looking `down` degrees below level, straight ahead, at a
 *  point `high` metres off the floor. */
export function gaze(eye: P3, down: number, high: number, lens: number): Shot {
  return {
    eye,
    look: [eye[0], high, eye[2] - (eye[1] - high) / Math.tan((down * Math.PI) / 180)],
    lens,
  }
}
/** Eyes `far` metres from `look`, `round` degrees to the right of straight
 *  in front of it and `up` degrees above it. */
export function orbit(look: P3, round: number, up: number, far: number, lens: number): Shot {
  const a = (round * Math.PI) / 180,
    e = (up * Math.PI) / 180
  return {
    eye: [look[0] + far * Math.sin(a) * Math.cos(e), look[1] + far * Math.sin(e), look[2] + far * Math.cos(a) * Math.cos(e)],
    look,
    lens,
  }
}

// What is being made stands on the worktop at (0, 0.9, 0.102).
const dough: P3 = [0, 0.93, 0.102]
const shots: Record<View, Record<Exclude<Subject, 'basket' | 'pot'>, Shot>> = {
  side: {
    // The scene's own view of the worktop, its window and tiles behind.
    dough: orbit([0, 0.966, 0.102], 35, 24, 1.018, 30),
    // Higher, to see the whole sheet.
    sheet: orbit([0, 0.94, 0.102], 33, 33, 1.02, 30),
    bowl: orbit([0, 0.966, 0.102], 35, 24, 1.018, 30),
  },
  stand: {
    dough: gaze([0, 1.52, 0.64], 46, 0.93, 34),
    sheet: gaze([0, 1.5, 0.6], 52, 0.9, 38),
    // Standing back a little while it rises, the window and wall in sight.
    bowl: gaze([0, 1.6, 0.7], 37, 0.93, 48),
  },
  work: {
    dough: { eye: [0, 1.36, 0.42], look: [0, 0.93, 0.13], lens: 42 },
    sheet: { eye: [0, 1.36, 0.34], look: [0, 0.9, 0.085], lens: 50 },
    bowl: { eye: [0, 1.38, 0.42], look: [0, 0.95, 0.13], lens: 44 },
  },
}
/** A step back from the worktop, looking at it as the proofing baskets
 *  were photographed, 31 degrees down: they are pictures, and look right
 *  from there alone. */
const basket = gaze([0, 1.57, 1.217], 31, 0.9, 16)

/**
 * The stance for a view of a subject. `pot` is the middle of the pot's
 * floor, for the stances at the hob.
 */
export function shotFor(view: View, subject: Subject, pot: P3 = dough): Shot {
  if (subject === 'basket') return basket
  if (subject !== 'pot') return shots[view][subject]
  const look: P3 = [pot[0], pot[1] + 0.045, pot[2]]
  if (view === 'side') return orbit(look, 24, 32, 0.95, 30)
  if (view === 'stand') return { eye: [pot[0] + 0.044, 1.58, pot[2] + 0.807], look, lens: 36 }
  return { eye: [pot[0] + 0.024, 1.44, pot[2] + 0.367], look, lens: 46 }
}

/**
 * The lens for a window `aspect` wide for its height. A window narrower
 * than `full` (a tablet or a phone held upright) keeps what it shows from
 * side to side at that shape by seeing more above and below, up to `most`
 * degrees, and past that shows less to either side.
 */
export function lensFor(lens: number, aspect: number, full = 1.15, most = 76) {
  const half = Math.tan((lens * Math.PI) / 360) * Math.max(1, full / aspect)
  return Math.min(most, (Math.atan(half) * 360) / Math.PI)
}

/** The stance `t` of the way (0 to 1) from one to another. */
export function between(a: Shot, b: Shot, t: number): Shot {
  const mix = (p: number, q: number) => p + (q - p) * t
  return {
    eye: [mix(a.eye[0], b.eye[0]), mix(a.eye[1], b.eye[1]), mix(a.eye[2], b.eye[2])],
    look: [mix(a.look[0], b.look[0]), mix(a.look[1], b.look[1]), mix(a.look[2], b.look[2])],
    lens: mix(a.lens, b.lens),
  }
}
