// What can go on the stretched sheet before it is folded: petals and bits
// sprinkled on, and one paste spread over it. Plain data and rules, so
// tests can load it.

import { grid, heightAt, type Survey } from './sheet.ts'

export type Sprinkle = 'petals' | 'walnuts' | 'cranberries' | 'chips' | 'olives'
export type Spread = 'jam' | 'chocolate' | 'sesame' | 'cheese'
export type Filler = Sprinkle | Spread

/** One cut-out in a kind's picture (public/fill/<kind>.webp, a row of
 *  square cells): where its middle is in the cell, how wide and tall it is,
 *  and how far down its foot is, all as fractions of the cell. */
type Cut = [x: number, y: number, w: number, h: number, foot: number]

/** `wide` is how wide a typical piece lies on the table, in dough units
 *  (one is about 8.6 cm; pieces are a little larger than life so they read).
 *  `light` ones drift down slowly; the others drop. `turn` is how far a
 *  piece may be turned in the picture plane, in radians: flat things can
 *  turn more than ones that stand up. */
export const sprinkles: Record<
  Sprinkle,
  { name: string; swatch: string; wide: number; light: boolean; turn: number; cuts: Cut[] }
> = {
  petals: {
    name: 'Rose petals',
    swatch: '#e0345a',
    wide: 0.33,
    light: true,
    turn: 0.3,
    cuts: [
      [0.505, 0.482, 0.563, 0.37, 0.657],
      [0.5, 0.487, 0.473, 0.403, 0.688],
      [0.484, 0.457, 0.688, 0.292, 0.606],
      [0.474, 0.474, 0.589, 0.444, 0.691],
      [0.492, 0.491, 0.618, 0.362, 0.659],
      [0.509, 0.486, 0.539, 0.37, 0.667],
      [0.482, 0.49, 0.628, 0.357, 0.669],
      [0.522, 0.456, 0.705, 0.399, 0.65],
      [0.526, 0.499, 0.534, 0.466, 0.725],
      [0.524, 0.484, 0.568, 0.495, 0.717],
      [0.527, 0.468, 0.705, 0.411, 0.667],
    ],
  },
  walnuts: {
    name: 'Walnuts',
    swatch: '#b9813f',
    wide: 0.23,
    light: false,
    turn: 0.15,
    cuts: [
      [0.5, 0.486, 0.662, 0.456, 0.715],
      [0.5, 0.482, 0.718, 0.461, 0.715],
      [0.529, 0.493, 0.368, 0.343, 0.657],
      [0.481, 0.497, 0.509, 0.484, 0.736],
      [0.498, 0.488, 0.653, 0.516, 0.741],
      [0.486, 0.48, 0.454, 0.331, 0.657],
      [0.503, 0.5, 0.44, 0.331, 0.648],
      [0.497, 0.489, 0.678, 0.572, 0.773],
      [0.503, 0.469, 0.681, 0.586, 0.771],
      [0.505, 0.483, 0.544, 0.477, 0.72],
      [0.503, 0.493, 0.398, 0.396, 0.683],
    ],
  },
  cranberries: {
    name: 'Dried cranberries',
    swatch: '#8f1d2c',
    wide: 0.19,
    light: false,
    turn: 0.3,
    cuts: [
      [0.495, 0.512, 0.46, 0.511, 0.747],
      [0.496, 0.491, 0.555, 0.368, 0.675],
      [0.495, 0.481, 0.56, 0.431, 0.69],
      [0.494, 0.502, 0.537, 0.557, 0.77],
      [0.496, 0.472, 0.612, 0.471, 0.71],
      [0.494, 0.483, 0.603, 0.451, 0.704],
      [0.475, 0.477, 0.647, 0.44, 0.681],
      [0.491, 0.509, 0.529, 0.575, 0.782],
      [0.494, 0.494, 0.635, 0.494, 0.739],
      [0.481, 0.482, 0.601, 0.457, 0.701],
      [0.502, 0.496, 0.658, 0.486, 0.736],
    ],
  },
  chips: {
    name: 'Chocolate chips',
    swatch: '#4a2a1c',
    wide: 0.155,
    light: false,
    turn: 0.1,
    cuts: [
      [0.5, 0.493, 0.516, 0.526, 0.758],
      [0.495, 0.542, 0.481, 0.487, 0.739],
      [0.493, 0.508, 0.561, 0.455, 0.723],
      [0.499, 0.553, 0.503, 0.552, 0.771],
      [0.493, 0.51, 0.535, 0.542, 0.768],
      [0.52, 0.49, 0.613, 0.539, 0.764],
      [0.478, 0.526, 0.581, 0.484, 0.732],
      [0.499, 0.558, 0.552, 0.603, 0.797],
      [0.51, 0.519, 0.565, 0.516, 0.755],
      [0.511, 0.501, 0.548, 0.513, 0.752],
      [0.501, 0.474, 0.558, 0.51, 0.748],
    ],
  },
  olives: {
    name: 'Olives',
    swatch: '#3a2530',
    wide: 0.21,
    light: false,
    turn: 0.2,
    cuts: [
      [0.496, 0.492, 0.517, 0.511, 0.75],
      [0.5, 0.501, 0.61, 0.486, 0.739],
      [0.498, 0.483, 0.621, 0.466, 0.714],
      [0.497, 0.496, 0.632, 0.503, 0.747],
      [0.503, 0.488, 0.66, 0.494, 0.739],
      [0.496, 0.496, 0.638, 0.539, 0.764],
      [0.497, 0.497, 0.638, 0.542, 0.767],
      [0.494, 0.496, 0.663, 0.59, 0.789],
      [0.491, 0.49, 0.615, 0.579, 0.781],
      [0.502, 0.493, 0.643, 0.582, 0.784],
    ],
  },
}

/** `gloss` is how strongly a paste shines, `clear` how much of the dough
 *  shows through where it is thin, `edge` how dark its rim is against the
 *  dough. Its look is a photo, public/fill/<kind>.webp; `fine` is how many
 *  times smaller than the others' the photo is laid (a jam's petals and
 *  ridges are small), and `glow` how much light a clear paste holds. */
export const spreads: Record<
  Spread,
  { name: string; swatch: string; gloss: number; clear: number; edge: number; fine?: number; glow?: number }
> = {
  jam: { name: 'Rose jam', swatch: '#b4233c', gloss: 1, clear: 0.55, edge: 0.3, glow: 1 },
  chocolate: { name: 'Chocolate spread', swatch: '#6b3d24', gloss: 0.7, clear: 0.1, edge: 0.45 },
  sesame: { name: 'Black sesame paste', swatch: '#34312f', gloss: 0.5, clear: 0.1, edge: 0.5 },
  cheese: { name: 'Cream cheese', swatch: '#f4eeda', gloss: 0.25, clear: 0, edge: 0.22 },
}

export const fillerName = (k: Filler) =>
  k in sprinkles ? sprinkles[k as Sprinkle].name : spreads[k as Spread].name

/** A sheet takes one paste and at most this many kinds of sprinkles, so it
 *  doesn't turn into a muddle. */
export const maxSprinkles = 2
/** And at most this many pieces in all. */
export const maxPieces = 140
/** The paste stops this far short of the sheet's edge, so the dough can
 *  seal when it is folded: about a centimetre. */
export const margin = 0.14
/** How wide the paste goes on under the spoon, and how far from the hand
 *  sprinkles land. */
export const spoon = 0.4,
  throwWide = 0.34

/** A sprinkle where it lies: table x and z, which cut-out it is, how far
 *  it is turned and how big it is next to its kind's usual size. */
export type Piece = { kind: Sprinkle; x: number; z: number; cut: number; turn: number; size: number }
/** Everything put on a sheet. A stroke is the spoon's path, x and z by turns. */
export type Filling = { spread: Spread | null; strokes: number[][]; pieces: Piece[] }

export const noFilling = (): Filling => ({ spread: null, strokes: [], pieces: [] })
export const copyFilling = (f: Filling): Filling => ({
  spread: f.spread,
  strokes: f.strokes.map((s) => [...s]),
  pieces: f.pieces.map((p) => ({ ...p })),
})

/** The kinds of sprinkles on the sheet, in the order they were first used. */
export function sprinkled(f: Filling) {
  const kinds: Sprinkle[] = []
  for (const p of f.pieces) if (!kinds.includes(p.kind)) kinds.push(p.kind)
  return kinds
}
/** Everything used, paste first: what the recipe records. */
export const fillers = (f: Filling): Filler[] => [
  ...(f.spread && f.strokes.length ? [f.spread] : []),
  ...sprinkled(f),
]

/** May this kind of sprinkle still go on? */
export function mayAdd(f: Filling, kind: Sprinkle) {
  if (f.pieces.length >= maxPieces) return false
  const kinds = sprinkled(f)
  return kinds.includes(kind) || kinds.length < maxSprinkles
}

/** Is the table point on the sheet and at least `inset` from its edge? */
export function onSheet(s: Survey, x: number, z: number, inset = 0) {
  if (heightAt(s, x, z) === 0) return false
  if (!inset) return true
  for (let a = 0; a < 8; a++)
    if (heightAt(s, x + Math.cos((a * Math.PI) / 4) * inset, z + Math.sin((a * Math.PI) / 4) * inset) === 0)
      return false
  return true
}

/** Where a sprinkle let go over (x, z) comes to lie, or nothing if it would
 *  miss the sheet or land on top of another piece. `rand` gives numbers from
 *  0 to 1. */
export function land(
  f: Filling,
  s: Survey,
  kind: Sprinkle,
  x: number,
  z: number,
  rand: () => number = Math.random,
): Piece | undefined {
  const { wide, turn, cuts } = sprinkles[kind]
  // Most fall close under the hand, a few further off.
  const far = throwWide * Math.sqrt(rand()) * (0.35 + 0.65 * rand()),
    angle = rand() * Math.PI * 2
  const px = x + Math.cos(angle) * far,
    pz = z + Math.sin(angle) * far * 0.8
  // A piece needs dough under all of it.
  if (!onSheet(s, px, pz, wide * 0.45)) return
  for (const p of f.pieces) {
    const room = (wide + sprinkles[p.kind].wide) * 0.5
    if ((p.x - px) ** 2 + ((p.z - pz) * 1.4) ** 2 < room * room) return
  }
  return {
    kind,
    x: px,
    z: pz,
    cut: Math.floor(rand() * cuts.length) % cuts.length,
    turn: (rand() * 2 - 1) * turn,
    size: 0.86 + rand() * 0.28,
  }
}

/** The part of the sheet paste may cover, as one number per survey cell:
 *  1 well inside, 0 at the margin and beyond, eased between so the edge of
 *  the paste is a smooth line. */
export function fence(s: Survey) {
  const across = Math.round((grid.x * 2) / grid.cell),
    deep = Math.round((grid.z * 2) / grid.cell),
    inside = new Float32Array(across * deep),
    reach = Math.ceil((margin * 2) / grid.cell)
  for (let z = 0; z < deep; z++)
    for (let x = 0; x < across; x++) {
      if (s.high[z * across + x] === 0) continue
      // How far to the nearest bare cell, up to twice the margin.
      let near = reach + 1
      for (let dz = -reach; dz <= reach; dz++)
        for (let dx = -reach; dx <= reach; dx++) {
          const qx = x + dx,
            qz = z + dz
          if (qx < 0 || qz < 0 || qx >= across || qz >= deep || s.high[qz * across + qx] === 0)
            near = Math.min(near, Math.hypot(dx, dz))
        }
      inside[z * across + x] = Math.min(1, (near * grid.cell) / (margin * 2))
    }
  return { inside, across, deep }
}
