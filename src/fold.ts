// Folding the filled sheet in three, pressing it and rolling it up: where
// every point of the flat sheet goes as that happens. Nothing here is
// simulated; each move is a number from 0 to 1 that bends the sheet round a
// line, as the 2.0 spec asks. Pure maths, so tests can load it.

import { floor } from './loaf.ts'

/** How far each move has gone, 0 to 1, in the order they are made: the
 *  left third folded over the middle, the right third over that, the stack
 *  pressed, the strip rolled up from its far end. */
export type Fold = { left: number; right: number; press: number; roll: number }
export const unfolded = (): Fold => ({ left: 0, right: 0, press: 0, roll: 0 })
export type Move = keyof Fold
export const moves: Move[] = ['left', 'right', 'press', 'roll']
/** The move that is due: the first one not finished, or none. */
export const due = (f: Fold): Move | undefined => moves.find((m) => f[m] < 1)

/** The flat sheet's measures: its extent on the table, the two lines it
 *  folds on, and how thick it is at its thickest. */
export type Strip = {
  x0: number
  x1: number
  z0: number
  z1: number
  /** Fold lines: the left third folds on `xa`, the right on `xb`. */
  xa: number
  xb: number
  thick: number
}
/** A hair's breadth kept between layers so the filling has somewhere to be. */
export const gap = 0.03
/** Pressing takes this much off the stack's height. */
export const squash = 0.2

export function measure(xyz: Float32Array): Strip {
  let x0 = 9,
    x1 = -9,
    z0 = 9,
    z1 = -9,
    top = floor
  for (let i = 0; i < xyz.length; i += 3) {
    x0 = Math.min(x0, xyz[i])
    x1 = Math.max(x1, xyz[i])
    z0 = Math.min(z0, xyz[i + 2])
    z1 = Math.max(z1, xyz[i + 2])
    top = Math.max(top, xyz[i + 1])
  }
  const third = (x1 - x0) / 3
  return { x0, x1, z0, z1, xa: x0 + third, xb: x1 - third, thick: top - floor }
}

/** How high the folded stack stands, pressed or not. */
export const stackHeight = (m: Strip, press = 0) => (3 * m.thick + 2 * gap) * (1 - squash * press)
/** The radius of the innermost turn of the roll. */
const core = (t: number) => t * 0.45
/** How far the roll's outside is from its middle once `rolled` of the strip
 *  is wound on: each turn adds the strip's thickness. */
export const rollRadius = (rolled: number, t: number) => Math.sqrt((rolled * t) / Math.PI + core(t) ** 2)

/** How much wider than its final crease a fold's bend is in mid-air, and
 *  how much further a lifted third droops over toward where it is going, in
 *  radians at its free edge. Dough is soft: a third being folded is never a
 *  flat board standing on a hinge. */
export const loop = 0.32,
  droop = 1.1,
  /** How far the ends of a third's edge trail behind its middle, where the
   *  hand has it. */
  trail = 0.2

/** Bends one point of the sheet round a fold line. `d` is how far past the
 *  line it lies, `y` its height over the table, `inner` the radius of the
 *  finished crease at the sheet's top face, `p` how far the fold has gone
 *  (0 to 1), `reach` how long the folding third is and `side` where along
 *  the fold line the point is, -1 to 1. Returns how far past the line
 *  (negative: back over the sheet) and how high.
 *
 *  The middle of the sheet's thickness keeps its length. From the fold line
 *  it turns through the fold's angle on an arc, wide while the third is in
 *  the air and tightening to the crease as it comes down, and beyond the
 *  arc it goes on curving a little, more the further out, so the third
 *  arches over instead of standing straight. */
function bend(
  d: number,
  y: number,
  thick: number,
  inner: number,
  p: number,
  reach: number,
  side: number,
): [number, number] {
  const air = Math.sin(Math.PI * Math.min(1, Math.max(0, p)))
  const angle = Math.PI * p * (1 - trail * air * side * side),
    radius = inner + thick / 2 + Math.min(loop, reach * 0.2) * air ** 0.8,
    arc = radius * angle,
    off = y - thick / 2
  let turned: number,
    px: number,
    py: number
  if (d <= arc) {
    turned = d / radius
    px = radius * Math.sin(turned)
    py = thick / 2 + radius * (1 - Math.cos(turned))
  } else {
    px = radius * Math.sin(angle)
    py = thick / 2 + radius * (1 - Math.cos(angle))
    const rest = Math.max(1e-4, reach - arc),
      sag = Math.min(Math.PI - angle, droop * air),
      at = (v: number) => angle + sag * Math.min(1, v / rest) ** 1.4,
      steps = 8,
      ds = (d - arc) / steps
    for (let i = 0; i < steps; i++) {
      const a = at((i + 0.5) * ds)
      px += Math.cos(a) * ds
      py += Math.sin(a) * ds
    }
    turned = at(d - arc)
  }
  return [px - off * Math.sin(turned), py + off * Math.cos(turned)]
}

/** Where the point of the flat sheet at (x, y, z) is, `f` into the folding.
 *  `y` is its height over the table. */
export function carry(m: Strip, f: Fold, x: number, y: number, z: number): [number, number, number] {
  const t = m.thick
  let h = y - floor
  const side = Math.max(-1, Math.min(1, (2 * z - m.z0 - m.z1) / Math.max(1e-4, m.z1 - m.z0)))
  // The left third over the middle, the right third over the left.
  if (x < m.xa && f.left > 0) {
    const [d, up] = bend(m.xa - x, h, t, gap / 2, f.left, m.xa - m.x0, side)
    x = m.xa - d
    h = up
  } else if (x > m.xb && f.right > 0) {
    const [d, up] = bend(x - m.xb, h, t, t / 2 + gap, f.right, m.x1 - m.xb, side)
    x = m.xb + d
    h = up
  }
  // Pressed, the stack is lower and a little wider.
  if (f.press > 0) {
    const mid = (m.xa + m.xb) / 2
    h *= 1 - squash * f.press
    x = mid + (x - mid) * (1 + 0.07 * f.press)
  }
  if (f.roll > 0) {
    // The strip is wound up from its far end. The roll stands where the
    // rolling has got to; what is wound on goes down the far side of it, up
    // and over, turn inside turn. As it goes the whole dough is drawn back,
    // so the finished roll ends up in the middle of the table.
    const deep = m.z1 - m.z0,
      high = stackHeight(m, f.press),
      rolled = f.roll * deep,
      front = m.z0 + rolled,
      back = front - z
    const slide = -f.roll * (m.z1 + m.z0) * 0.5 - f.roll * deep * 0.5
    if (back > 0) {
      const outer = rollRadius(rolled, high),
        here = Math.sqrt(((rolled - back) * high) / Math.PI + core(high) ** 2),
        round = ((2 * Math.PI) / high) * (outer - here),
        // The first turn is tight: there the layers are squeezed toward
        // the middle of the roll instead of passing through it. Where the
        // strip goes in under the roll it is still as it lay, and takes
        // a hand's breadth to be squeezed.
        tight = here >= 1.3 * high ? here - h : here * (1 - h / (1.3 * high)),
        ease = Math.min(1, back / 0.3),
        k = ease * ease * (3 - 2 * ease),
        r = (here - h) * (1 - k) + tight * k
      z = front - r * Math.sin(round)
      // (A hair's lift once it has left the table, so the roll rests on
      // the strip it is rolling over instead of sinking into it.)
      h = outer - r * Math.cos(round) + 0.02 * Math.min(1, round / Math.PI)
    }
    z += slide
  }
  return [x, floor + h, z]
}

/** Folds the whole sheet: `flat` is every point of it lying flat, `out`
 *  gets where each is now. */
export function foldAll(flat: Float32Array, out: Float32Array, m: Strip, f: Fold) {
  for (let i = 0; i < flat.length; i += 3) {
    const p = carry(m, f, flat[i], flat[i + 1], flat[i + 2])
    out[i] = p[0]
    out[i + 1] = Math.max(floor, p[1])
    out[i + 2] = p[2]
  }
}

/** The finished roll as one smooth piece of dough, seam down: a short log
 *  lying across the table. `unit` is the dough's points on a ball, as it
 *  was first made, so they spread evenly over the log. */
export function log(unit: Float32Array, out: Float32Array, m: Strip) {
  const high = stackHeight(m, 1),
    r = rollRadius(m.z1 - m.z0, high),
    half = ((m.xb - m.xa) * 1.07) / 2 + r * 0.25,
    mid = (m.xa + m.xb) / 2
  for (let i = 0; i < unit.length; i += 3) {
    const ux = unit[i],
      uy = unit[i + 1],
      uz = unit[i + 2]
    // Along the log its ends are rounded off; round it, it is a circle
    // that has sat down under its own weight: all of its length lies on the
    // table, its ends too, and its underside is broad, not a line.
    const along = Math.sign(ux) * (1 - (1 - Math.abs(ux)) ** 1.7),
      ring = Math.hypot(uy, uz) || 1,
      // Rolled by hand it is never quite even: a little fuller here,
      // a little slimmer there.
      uneven = 1 + 0.022 * Math.sin(along * 4.7 + 0.8) + 0.012 * Math.sin(along * 9.1 + Math.atan2(uy, uz) * 2),
      girth = Math.sqrt(Math.max(0, 1 - Math.abs(along) ** 3.2)) * uneven
    out[i] = mid + along * half
    out[i + 1] = Math.max(floor, floor + r * 1.8 * girth * ((1 + uy / ring) / 2) ** 1.4)
    out[i + 2] = (uz / ring) * girth * r * 1.06
  }
}

/** How much of a sprinkle lying at `x` on the flat sheet still shows: one
 *  on a third that is lifting slides out of sight as it tips, and one in
 *  the middle is covered when the left third comes down on it. */
export function showing(m: Strip, f: Fold, x: number) {
  const fade = (v: number, from: number, to: number) => 1 - Math.min(1, Math.max(0, (v - from) / (to - from)))
  if (x < m.xa) return fade(f.left, 0.22, 0.42)
  if (x > m.xb) return fade(f.right, 0.22, 0.42)
  return fade(f.left, 0.78, 0.94)
}
