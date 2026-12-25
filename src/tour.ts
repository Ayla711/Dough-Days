// The first visit: what a new player is told at each step, what they have
// already been told, and what opens the game. Pure data and rules, so tests
// can load it; guide.ts draws it.

import type { Step } from './flow.ts'

/** What the looping demo beside a tip shows the pointer doing. */
export type Demo = 'press' | 'roll' | 'spread' | 'fold' | 'draw' | 'cut' | 'wait' | 'serve'
export type Tip = {
  title: string
  say: string
  demo: Demo
  /** The sentence with the camera on, where the mouse's doesn't fit: which
   *  hand does what is in the moves list under it. */
  hand?: string
  /** Said once the player has made the step's move for the first time. */
  nice?: string
}

// One tip per step, shown the first time the player arrives there. Each
// names the step's one main move; the moves list under it (the same rows as
// the Controls panel) has the rest.
export const tips: Record<Step, Tip> = {
  knead: {
    title: 'Knead the dough',
    say: 'Drag across the dough to press it into shape. When you like it, press Stretch it.',
    hand: 'Work the dough with your hand: the moves are listed below. When you like it, press Stretch it.',
    demo: 'press',
    nice: 'Nice! Keep kneading, or move on when you like it.',
  },
  stretch: {
    title: 'Roll it into a sheet',
    say: 'Pick up the rolling pin at the bottom left and drag in any direction until the dough fills the dashed outline.',
    hand: 'Flatten the dough and pull it out until it fills the dashed outline, or choose Rolling pin at the top.',
    demo: 'roll',
  },
  fill: {
    title: 'Add a filling',
    say: 'Choose Spread or Sprinkle at the top, pick an ingredient and drag over the dough. Plain is fine too.',
    hand: 'Choose Spread or Sprinkle at the top and pick an ingredient, then move your hand over the dough. Plain is fine too.',
    demo: 'spread',
  },
  fold: {
    title: 'Fold and roll',
    say: 'Drag one side across, then the other, like a letter. Hold on the dough to press it, then drag toward you to roll it up.',
    hand: 'Fold one side across, then the other, like a letter. Press the stack down, then roll it up toward you.',
    demo: 'fold',
  },
  rise: {
    title: 'Let it rise',
    say: 'Nothing to do here. The dough rests in its bowl; press Skip if you would rather not wait.',
    demo: 'wait',
  },
  shape: {
    title: 'Shape the loaf',
    say: 'Pick Round or Oval at the top, then drag toward you a few times to draw the skin tight.',
    hand: 'Pick Round or Oval at the top, then draw the dough toward you a few times to tighten its skin.',
    demo: 'draw',
  },
  proof: {
    title: 'Proof in the basket',
    say: 'The loaf rests seam up in its basket. Skip works here too.',
    demo: 'wait',
  },
  score: {
    title: 'Dust and score',
    say: 'Pick Dust, Glaze or Score at the top and drag. With Score, each drag across the loaf is one cut that opens in the oven.',
    hand: 'Pick Dust, Glaze or Score at the top. A cut made with Score opens in the oven.',
    demo: 'cut',
  },
  bake: {
    title: 'Into the oven',
    say: 'Watch the crust colour and the cuts open. Skip finishes the bake.',
    demo: 'wait',
  },
  slice: {
    title: 'Slice and top',
    say: 'Press Cut it and drag across the bake.',
    demo: 'cut',
  },
  photo: {
    title: 'Your bake is ready',
    say: 'It is saved in My Bakery. Drag to turn it, press Cut it and drag across to slice it, then add toppings and plate up. The camera button saves a photo.',
    demo: 'serve',
  },
}

/** What a player has been shown so far. Kept in the browser. */
export type Seen = {
  /** The opening film has played or been skipped. */
  intro: boolean
  /** The welcome card has been answered. */
  welcome: boolean
  /** The player asked for no more tips. */
  off: boolean
  /** Steps whose tip has been shown. */
  steps: Step[]
  /** The first lesson with the camera on is done. */
  hands: boolean
}
export const fresh = (): Seen => ({ intro: false, welcome: false, off: false, steps: [], hands: false })
export const key = 'dough-days-tour'

/** Reads what was stored; anything missing or broken counts as not seen. */
export function parse(raw: string | null | undefined): Seen {
  const seen = fresh()
  if (!raw) return seen
  try {
    const kept = JSON.parse(raw)
    if (!kept || typeof kept !== 'object') return seen
    for (const flag of ['intro', 'welcome', 'off', 'hands'] as const) seen[flag] = kept[flag] === true
    if (Array.isArray(kept.steps))
      seen.steps = [...new Set<Step>(kept.steps.filter((s: unknown) => typeof s === 'string' && s in tips))]
  } catch {
    // Not ours, or cut short: start over.
  }
  return seen
}

/** What the game opens with: the film (once there is one), then the welcome
 *  card, then nothing. `cg` says the film may play; `quiet` (tour=off in the
 *  address) opens straight into the game. */
export function opening(seen: Seen, cg: boolean, quiet = false): 'intro' | 'welcome' | 'none' {
  if (quiet) return 'none'
  if (cg && !seen.intro) return 'intro'
  return seen.welcome ? 'none' : 'welcome'
}

/** Whether arriving at a step should bring up its tip. */
export const due = (seen: Seen, step: Step) => !seen.off && seen.welcome && !seen.steps.includes(step)

export const told = (seen: Seen, step: Step): Seen =>
  seen.steps.includes(step) ? seen : { ...seen, steps: [...seen.steps, step] }

/** Everything shown again from the start, as How to play offers. */
export const again = (seen: Seen): Seen => ({ ...seen, off: false, welcome: true, steps: [], hands: false })

/** The first lesson with the camera on, in the order it is given. */
export type Lesson = 'check' | 'try' | 'nice'
export function lesson(g2: boolean) {
  return {
    check: { title: 'Show me one hand', say: 'Hold a hand up where the camera can see it.' },
    try: g2
      ? { title: 'Press the dough', say: 'Press down with a flat hand, like squashing the dough.' }
      : { title: 'Press the dough', say: 'Point at the dough with one finger to press it.' },
    nice: g2
      ? { title: 'Nice!', say: 'An open hand only moves the cursor. Push down to touch the dough; use both hands to press faster.' }
      : { title: 'Nice!', say: 'Each step has its own hand moves. They are listed here and under Hand gestures in the menu.' },
    /** Said when nothing has worked for `patience` seconds. */
    stuck: 'Not working? Move back until your whole hand is in the picture, face the light and keep your hand in view.',
  }
}
/** Seconds of trying before the lesson offers help. */
export const patience = 15

/** Which part of the lesson follows. A hand in view ends the check; a stroke
 *  made by a hand ends the try. Away from Knead there is nothing to try, so
 *  the check leads straight to the last card. */
export function advance(now: Lesson, event: 'hand' | 'stroke', kneading: boolean): Lesson {
  if (now === 'check' && event === 'hand') return kneading ? 'try' : 'nice'
  if (now === 'try' && event === 'stroke') return 'nice'
  return now
}
