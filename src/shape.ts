// Shaping the risen dough into a round or an oval loaf, and how it sits in
// its proofing basket. Pure maths, so tests can load it.

import { floor } from './loaf.ts'

/** The two loaves of the full bake: a round goes in the round basket, an
 *  oval in the long one. */
export type Loaf = 'round' | 'oval'
export const loaves: Record<Loaf, { name: string }> = {
  round: { name: 'Round' },
  oval: { name: 'Oval' },
}
/** How the dough has been shaped: which loaf, and how tight its skin has
 *  been drawn, 0 (slack, as it fell from the bowl) to 1. */
export type Shaped = { kind: Loaf; tight: number }
export const unshaped = (): Shaped => ({ kind: 'round', tight: 0 })

/** Half the width, the height and half the depth of each loaf, slack and
 *  drawn tight. Tightening gathers the dough in and stands it up. */
const size: Record<Loaf, { slack: [number, number, number]; tight: [number, number, number] }> = {
  round: { slack: [1.74, 1.02, 1.7], tight: [1.42, 1.6, 1.4] },
  oval: { slack: [2.02, 0.98, 1.42], tight: [1.85, 1.45, 1.02] },
}
const ease = (k: number) => k * k * (3 - 2 * k)
/** Half width, height and half depth of a loaf drawn `tight`. */
export function measures(kind: Loaf, tight: number): [number, number, number] {
  const s = size[kind],
    k = ease(Math.min(1, Math.max(0, tight)))
  return [0, 1, 2].map((i) => s.slack[i] + (s.tight[i] - s.slack[i]) * k) as [number, number, number]
}
/** One drag toward the player draws the skin this much tighter per unit
 *  of table it covers. */
export const pull = 0.115
/** Tight enough to hold its shape in the oven. */
export const taut = 0.6

/** How the top of dough lying upside down is drawn in where it was
 *  gathered: an oval's seam runs its length, pinched shut; a round's
 *  folds meet in a pucker at its middle. Height to add at a point of the
 *  top, `y` being how far up the ball that point began. */
function gathered(kind: Loaf, px: number, pz: number, ax: number, y: number) {
  const top = Math.min(1, Math.max(0, (y - 0.25) / 0.3))
  if (!top) return 0
  if (kind === 'round') {
    const far = Math.hypot(px, pz),
      turn = Math.atan2(pz, px)
    return (
      top *
      (-0.085 * Math.exp(-((far / 0.16) ** 2)) -
        0.05 * Math.exp(-far / 0.5) * Math.min(1, far / 0.14) * Math.max(0, Math.cos(turn * 5 + far * 1.6)) ** 2)
    )
  }
  const off = pz - 0.03 * Math.sin(px * 2.3 + 0.5) - 0.012 * Math.sin(px * 7.1),
    pinch = 0.88 + 0.12 * Math.cos(px * 9)
  return (
    top *
    Math.max(0, 1 - (Math.abs(px) / (0.82 * ax)) ** 6) *
    (0.03 * Math.exp(-(((Math.abs(off) - 0.2) / 0.11) ** 2)) - 0.1 * pinch * Math.exp(-((off / 0.08) ** 2)))
  )
}

/**
 * The dough as a loaf: `unit` is its points on a ball, as it was first
 * made, `out` gets where each is. Slack dough is a low, lumpy mound;
 * drawn tight it is smooth and stands tall. `seam` (0 to 1) is for dough
 * lying upside down in its basket: the gathered seam shows as a pinched
 * line along its top.
 */
export function form(unit: Float32Array, out: Float32Array, kind: Loaf, tight: number, seam = 0) {
  const [ax, high, az] = measures(kind, tight),
    slack = 1 - ease(Math.min(1, Math.max(0, tight)))
  // A ball sunk into the table: the flatter the dough, the less of the
  // ball stands above it.
  const round = high * (0.62 + 0.14 * slack),
    middle = high - round
  for (let i = 0; i < unit.length; i += 3) {
    const x = unit[i],
      y = unit[i + 1],
      z = unit[i + 2],
      turn = Math.atan2(z, x)
    // Slack dough has slumped unevenly and is full of gas; these go as it
    // is tightened.
    const lumps =
      1 +
      slack * (0.045 * Math.sin(turn * 3 + 1.1) + 0.03 * Math.sin(turn * 5 + 4) + 0.016 * Math.sin(x * 11 + z * 7) * Math.sin(z * 9 - 2)) +
      0.008 * Math.sin(turn * 7 + y * 5)
    const wide = (1 - y * 0.09) * lumps
    let up = middle + round * y * (1 + slack * 0.03 * Math.sin(x * 8 + 2) * Math.sin(z * 7))
    const px = x * ax * wide,
      pz = z * az * wide
    if (seam > 0) up += seam * gathered(kind, px, pz, ax, y)
    out[i] = px
    out[i + 1] = Math.max(floor, floor + up)
    out[i + 2] = pz
  }
}

/** A step up the picture is this much height, and a step toward the
 *  camera across the table this much: main.ts's camera looks down so. */
const rise = 8.57 / Math.hypot(5.15, 8.57),
  lie = 5.15 / Math.hypot(5.15, 8.57)
/**
 * A proofing basket, measured off its photo (public/props/basket-*.webp,
 * the whole basket with its shadow and the near side of its wall alone):
 * the picture's size, the middle of the foot it stands on and the middle
 * of its opening, half the opening's width and half its height, all in
 * pixels, and how square the opening's ends are (2 is an ellipse). `a` is
 * half the opening's width in the game's units, which sets the scale.
 * `foot` is how wide the inside is at its floor, for a width of 1 at the
 * rim.
 */
function basket(size: number[], base: number[], rim: number[], half: number, deep: number, square: number, a: number, foot: number) {
  const px = half / a
  return {
    size,
    base,
    rim,
    px,
    square,
    a,
    /** Half the opening's depth, front to back. */
    b: deep / px / lie,
    /** Height of the rim above the table, and of the floor inside. */
    high: (base[1] - rim[1]) / px / rise,
    floor: 0.09,
    foot,
  }
}
export const baskets = {
  round: basket([928, 674], [413.5, 459.1], [413.5, 215.3], 381, 204.2, 2, 1.5, 0.56),
  oval: basket([1187, 561], [528, 328.4], [528, 170.2], 497, 139.8, 3, 1.95, 0.8),
} satisfies Record<Loaf, ReturnType<typeof basket>>

/**
 * The dough in its basket, seam up: `risen` is how far it has proofed, 0
 * to 1. It goes in slack and low, with room round it, and swells until it
 * lies against the wall and domes up to the rim; dough drawn tighter
 * stands prouder. Heights are above the table the basket stands on.
 */
export function nest(unit: Float32Array, out: Float32Array, kind: Loaf, tight: number, risen: number) {
  const k = baskets[kind],
    deep = k.high - k.floor,
    t = ease(Math.min(1, Math.max(0, tight))),
    p = Math.min(1, Math.max(0, risen))
  // The basket is a bowl: narrower toward its floor.
  const wall = (h: number) => k.foot + (1 - k.foot) * Math.min(1, Math.max(0, h)) ** 0.55
  // Where the dough's shoulder lies against the wall, as a part of the
  // basket's depth; above it the dough domes, below it follows the wall.
  const edge = 0.42 + 0.26 * p,
    reach = wall(edge) * (0.88 + 0.08 * p),
    dome = deep * (0.22 + 0.08 * t + 0.14 * p),
    // Slack dough lies flat across; tight dough is rounder.
    box = 2.5 - 0.35 * t,
    plan = 2 + (k.square - 2) * 0.6
  for (let i = 0; i < unit.length; i += 3) {
    const x = unit[i],
      y = unit[i + 1],
      z = unit[i + 2],
      far = Math.hypot(x, z) || 1e-6,
      q = (far ** box + Math.abs(y) ** box) ** (1 / box),
      out2 = far / q,
      up = y / q
    const c = x / far,
      s = z / far,
      ends = (Math.abs(c) ** plan + Math.abs(s) ** plan || 1) ** (-1 / plan),
      narrow = up < 0 ? wall(edge * (1 + up)) / wall(edge) : 1,
      r = out2 * ends * reach * narrow
    const px = c * r * k.a,
      pz = s * r * k.b
    let h = k.floor + (up > 0 ? edge * deep + dome * up : edge * deep * (1 + up))
    if (up > 0) h += (0.55 + 0.45 * p) * gathered(kind, px, pz, k.a * reach, y)
    out[i] = px
    out[i + 1] = floor + Math.max(0, h)
    out[i + 2] = pz
  }
  // For the shade between dough and wall: how high the dough's shoulder
  // is, and how far out it and the wall there reach, for a rim of 1.
  return { shoulder: floor + k.floor + edge * deep, reach, wall: wall(edge) }
}
