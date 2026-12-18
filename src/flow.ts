// The baking steps, the two orders they can be played in, and the record of
// what went into a bake. Pure data and rules, so tests can load it.

import { powders, glazes, type Powder, type Glaze } from './topping.ts'
import type { Filler } from './fill.ts'

export type Step =
  | 'knead'
  | 'stretch'
  | 'fill'
  | 'fold'
  | 'rise'
  | 'shape'
  | 'proof'
  | 'score'
  | 'bake'
  | 'slice'
  | 'photo'

// Names shown in the step bar.
export const label: Record<Step, string> = {
  knead: 'Knead',
  stretch: 'Stretch',
  fill: 'Fill',
  fold: 'Fold & roll',
  rise: 'Rise',
  shape: 'Shape',
  proof: 'Proof',
  score: 'Dust & score',
  bake: 'Bake',
  slice: 'Slice & top',
  photo: 'Finish',
}

// The full sourdough-style bake, as in the 2.0 spec.
export const fullFlow: readonly Step[] = [
  'knead',
  'stretch',
  'fill',
  'fold',
  'rise',
  'shape',
  'proof',
  'score',
  'bake',
  'slice',
  'photo',
]

// Steps that exist in the game so far. A flow only shows the built ones.
export const built: ReadonlySet<Step> = new Set<Step>([
  'knead',
  'stretch',
  'fill',
  'fold',
  'rise',
  'shape',
  'proof',
  'score',
  'bake',
  'photo',
])

// Quick bake skips the filling and shaping steps.
export const quickFlow: readonly Step[] = fullFlow.filter(
  (s) => !['stretch', 'fill', 'fold', 'shape', 'proof'].includes(s),
)

export const flow = (quick = true) =>
  (quick ? quickFlow : fullFlow).filter((s) => built.has(s))

// Timed animations that take no input.
export const timed = (s: Step) => s === 'rise' || s === 'proof' || s === 'bake'

// Only the idle interval can be skipped, never a player action.
export const canSkip = (stage: Step, progress: number, lidOn: boolean) =>
  timed(stage) && progress < (stage === 'bake' && lidOn ? 0.5 : 1)

// Back moves one step only, and never from a baked loaf to before the bake.
export function canGoBack(steps: readonly Step[], at: number) {
  if (at <= 0 || at >= steps.length) return false
  const oven = steps.indexOf('bake')
  return oven < 0 || at <= oven || at - 1 > oven
}

// Going back to a hands-on step shows the dough as it was left there, so the
// work isn't lost; going back to a timed step replays it from the hands-on
// step before it. Returns the step whose saved dough to show.
export function snapshotFor(steps: readonly Step[], to: number) {
  for (let i = to; i >= 0; i--) if (!timed(steps[i])) return steps[i]
  return undefined
}

export type Flavour =
  | 'plain'
  | 'rose'
  | 'cocoa'
  | 'matcha'
  | 'sesame'
  | 'wheat'
export type Topping = Powder | Glaze

export type Recipe = {
  flavour: Flavour
  shape: 'bread' | 'muffin'
  toppings: Topping[]
  /** What was sprinkled and spread on the sheet before it was folded. */
  fillings?: Filler[]
  /** Which loaf the full bake's dough was shaped into. */
  loaf?: 'round' | 'oval'
  /** How many cuts were scored. Bakes saved before scoring existed have none. */
  cuts?: number
  quick: boolean
}

export const newRecipe = (shape: Recipe['shape'] = 'bread'): Recipe => ({
  flavour: 'plain',
  shape,
  toppings: [],
  quick: true,
})

export const flavourName: Record<Flavour, string> = {
  plain: '',
  rose: 'Rose',
  cocoa: 'Cocoa',
  matcha: 'Matcha',
  sesame: 'Black Sesame',
  wheat: 'Whole Wheat',
}
// A topping this version doesn't know (from a bake kept by another one) is
// shown by its own word.
export const toppingName = (t: Topping) =>
  powders[t as Powder]?.name ?? glazes[t as Glaze]?.name ?? String(t)
// Flour, milk and egg wash are how most loaves are finished, so they don't
// make it into the name.
const plainFinish: Topping[] = ['flour', 'milk', 'egg']

// A short title for the bake, e.g. "Matcha Cinnamon Loaf".
export function recipeName(r: Recipe) {
  const words = [
    flavourName[r.flavour],
    ...(r.toppings ?? [])
      .filter((t) => !plainFinish.includes(t))
      .map((t) => toppingName(t).replace('Powdered sugar', 'Sugar')),
    r.shape === 'muffin' ? 'Muffin' : 'Loaf',
  ].filter(Boolean)
  if (words.length === 1) words.unshift(r.shape === 'muffin' ? 'Plain' : 'Country')
  return words.join(' ')
}
