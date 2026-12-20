// What can go on the dough before the bake: powders dusted on, glazes
// brushed on, and cuts scored with a blade. Plain data and rules, so tests
// can load it.

import { spreads as fillings, type Spread } from './spreads.ts'

export type Powder = 'flour' | 'cinnamon' | 'cocoa' | 'matcha' | 'sugar'
export type Glaze = 'butter' | 'egg' | 'honey' | 'milk'
export type { Spread }

// Creams and preserves use the same macro photographs before and after baking.
export function garnishPhoto(key: Spread | Fruit) {
  if (key in fruits) return './fruit/' + key + '.webp'
  return (spreads[key as Spread].shared ? './fill/' : './spreads/') + key + '.webp'
}

/** `colour` is the powder on raw dough, in the dough shader's colour space.
 *  Dark powders bake a shade darker; the shader works that out from it. */
export const powders: Record<
  Powder,
  { name: string; swatch: string; colour: [number, number, number] }
> = {
  flour: { name: 'Flour', swatch: '#fbf6ea', colour: [1.07, 1.03, 0.96] },
  cinnamon: { name: 'Cinnamon', swatch: '#8a4a1b', colour: [0.345, 0.117, 0.029] },
  cocoa: { name: 'Cocoa', swatch: '#5a3524', colour: [0.26, 0.14, 0.085] },
  matcha: { name: 'Matcha', swatch: '#9aa85a', colour: [0.5, 0.58, 0.22] },
  sugar: { name: 'Powdered sugar', swatch: '#ffffff', colour: [1.12, 1.11, 1.09] },
}

/** `tint` is how the wet glaze colours raw dough, `deepen` how much further
 *  the crust browns under it, `gloss` how shiny it bakes. */
export const glazes: Record<
  Glaze,
  {
    name: string
    swatch: string
    tint: [number, number, number]
    deepen: number
    gloss: number
  }
> = {
  butter: { name: 'Butter', swatch: '#f3cf6b', tint: [1.1, 0.76, 0.28], deepen: 0, gloss: 0.3 },
  egg: { name: 'Egg wash', swatch: '#e9a83a', tint: [1.08, 0.7, 0.2], deepen: 0.34, gloss: 0.55 },
  honey: { name: 'Honey', swatch: '#d98a1f', tint: [1.02, 0.6, 0.16], deepen: 0.26, gloss: 0.42 },
  milk: { name: 'Milk', swatch: '#f4ead8', tint: [1.08, 0.98, 0.84], deepen: 0.1, gloss: 0.06 },
}

/** What can be spread on a slice of the bake. `colour` is the spread
 *  itself, 0 to 1; gloss sets the wet highlight strength. */
export const spreads: Record<
  Spread,
  { name: string; swatch: string; colour: [number, number, number]; gloss: number; shared?: boolean }
> = {
  jam: { gloss: 1, name: 'Strawberry jam', swatch: '#c2223a', colour: [0.66, 0.07, 0.12] },
  chocolate: { gloss: .57, name: 'Chocolate spread', swatch: '#5b3220', colour: [0.34, 0.18, 0.1] },
  sesame: { gloss: .24, name: 'Black sesame paste', swatch: '#3d3a3a', colour: [0.22, 0.21, 0.21] },
  lemon: { ...fillings.lemon, colour: [.95, .67, .09], shared: true },
  peanut: { ...fillings.peanut, colour: [.69, .38, .14], shared: true },
  pistachioCream: { ...fillings.pistachioCream, colour: [.61, .66, .24], shared: true },
  preserve: { ...fillings.preserve, colour: [.33, .055, .19], shared: true },
  cheese: { gloss: .13, name: 'Cream cheese', swatch: '#fbf6ea', colour: [0.9, 0.87, 0.8] },
}

export type Fruit = 'strawberry' | 'blueberry' | 'kiwi' | 'banana' | 'fig'

/** Fruit to lay on the cut bread, a piece at a time. `size` is how wide a
 *  piece is, in dough units (the loaf is about 3 wide); `pieces` how many
 *  different ones its photo (public/fruit/) holds, side by side. */
export const fruits: Record<Fruit, { name: string; swatch: string; size: number; pieces: number }> = {
  strawberry: { name: 'Strawberry slices', swatch: '#ee4b3a', size: 0.4, pieces: 8 },
  blueberry: { name: 'Blueberries', swatch: '#46507e', size: 0.21, pieces: 8 },
  banana: { name: 'Banana slices', swatch: '#ffe0a3', size: 0.39, pieces: 4 },
  fig: { name: 'Fresh figs', swatch: '#973849', size: 0.52, pieces: 4 },
  kiwi: { name: 'Kiwi slices', swatch: '#9bc53d', size: 0.5, pieces: 6 },
}

/** A loaf takes at most this many cuts. */
export const maxCuts = 5
/** A stroke shorter than this, in dough units (the loaf is about 3 wide), is
 *  a nick, not a cut. */
export const minCut = 0.45
/** Every cut is stored as this many points, evenly spaced along it. */
export const cutPoints = 16

type P3 = [number, number, number]
const gap = (a: P3, b: P3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])

/** Length of a path of points. */
export function pathLength(path: P3[]) {
  let sum = 0
  for (let i = 1; i < path.length; i++) sum += gap(path[i - 1], path[i])
  return sum
}

/** The path as `n` points evenly spaced along its length. */
export function resample(path: P3[], n = cutPoints): P3[] {
  const total = pathLength(path)
  if (path.length < 2 || !total) return Array.from({ length: n }, () => path[0])
  const out: P3[] = []
  let i = 1,
    before = 0
  for (let k = 0; k < n; k++) {
    const want = (total * k) / (n - 1)
    while (i < path.length - 1 && before + gap(path[i - 1], path[i]) < want)
      before += gap(path[i - 1], path[i++])
    const a = path[i - 1],
      b = path[i],
      t = Math.min(1, Math.max(0, (want - before) / (gap(a, b) || 1)))
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])
  }
  return out
}

/** Whether a drawn path may be added to `have` cuts, or why not. */
export function cutVerdict(path: P3[], have: number) {
  if (have >= maxCuts) return 'full'
  return pathLength(path) < minCut ? 'short' : 'ok'
}
