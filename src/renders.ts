// The opening film, shot by shot: the pictures it takes from the 3D kitchen
// and the words the page puts over them. Until the renders exist it is put
// together from stand-ins (the painted kitchen that is on screen, moved in
// 2D) and only plays when asked for with ?intro. Whoever delivers the
// renders puts the files in public/intro/, names them here and sets `ready`.
// docs/codex-handoff-onboarding.md has the sizes and the camera for each.
// Pure, so tests can load it; opening.ts plays it.

import type { Step } from './flow.ts'

/** Where a still is looked at: the point of the picture (0 to 1 across and
 *  down) held in the middle of the screen, and how far it is zoomed in
 *  (1 = the picture just covers the screen). */
export type Frame = [x: number, y: number, zoom: number]
export type Shot = {
  id: string
  name: string
  seconds: number
  /** A file under public/, or '' for the stand-in. A .webm or .mp4 is played
   *  as it is; a still is moved from `from` to `to`. */
  file: string
  from: Frame
  to: Frame
  /** A film's last frame as a still, shown in its place when the player's
   *  system asks for less motion. */
  poster?: string
  /** The game's name over the shot, and a line of words under it. */
  title?: string
  caption?: string
  /** The baking step the shot shows, or the two it shows: each one's number
   *  and name go before the caption, as the game's step bar has them. */
  step?: Step | Step[]
}

/** True once the real renders are in: the film then opens the first visit,
 *  and every shot is its film and poster in public/intro/ (see `filed`). */
export const ready = false

/** Where a shot's film and its poster (the film's last frame) are. */
export const filed = (id: string) => ({ file: `intro/${id}.mp4`, poster: `intro/${id}.webp` })

// The opening film: the kitchen in the morning, the tools, the bake step by
// step (a caption leaves out a step's name where the label before it has
// it), then up to the view the game is played in. `from` and `to` are for
// the stand-ins, moves over the painted kitchen. A shot whose film is not
// in public/intro/ is left out when the film plays, so a shorter cut needs
// nothing changed here.
const written: Omit<Shot, 'file' | 'poster'>[] = [
  { id: 's01', name: 'Window light', seconds: 3.5, from: [0.36, 0.2, 2.6], to: [0.4, 0.3, 2.3], title: 'Dough Days' },
  { id: 's02', name: 'Along the counter', seconds: 4, from: [0.72, 0.4, 2], to: [0.3, 0.42, 2], caption: 'A small kitchen and a slow morning.' },
  { id: 's03', name: 'The tools', seconds: 3, from: [0.3, 0.62, 2.2], to: [0.4, 0.66, 2], caption: 'Pick up the tools as you go.' },
  { id: 's04', name: 'Knead', seconds: 3, from: [0.5, 0.56, 2.4], to: [0.5, 0.58, 2.1], step: 'knead', caption: 'Press and pull the dough into shape.' },
  { id: 's05', name: 'Stretch', seconds: 3, from: [0.42, 0.6, 2.2], to: [0.56, 0.6, 2.2], step: 'stretch', caption: 'Roll it into a sheet.' },
  { id: 's06', name: 'Fill', seconds: 3, from: [0.6, 0.5, 2.4], to: [0.54, 0.56, 2.2], step: 'fill', caption: 'Spread and sprinkle what you like.' },
  { id: 's07', name: 'Fold and roll', seconds: 3, from: [0.5, 0.62, 2], to: [0.5, 0.56, 2.3], step: 'fold', caption: 'Fold it like a letter, then roll it up.' },
  { id: 's08', name: 'Rise', seconds: 3, from: [0.44, 0.5, 2.2], to: [0.48, 0.52, 2.5], step: 'rise', caption: 'Let it rest.' },
  { id: 's09', name: 'Shape and proof', seconds: 3, from: [0.56, 0.58, 2.4], to: [0.48, 0.56, 2.1], step: ['shape', 'proof'], caption: 'Draw it tight, then rest it in the basket.' },
  { id: 's10', name: 'Dust and score', seconds: 3, from: [0.5, 0.54, 2.6], to: [0.52, 0.56, 2.3], step: 'score', caption: 'Flour it and cut the top.' },
  { id: 's11', name: 'Bake', seconds: 3.5, from: [0.5, 0.4, 1.8], to: [0.5, 0.44, 2.2], step: 'bake', caption: 'Watch it rise and brown.' },
  { id: 's12', name: 'Slice', seconds: 3.5, from: [0.44, 0.58, 2.3], to: [0.54, 0.58, 2.3], step: 'photo', caption: 'Slice. Pick up the bread knife.' },
  { id: 's13', name: 'Top and serve', seconds: 3.5, from: [0.56, 0.56, 2.4], to: [0.5, 0.56, 2], step: 'photo', caption: 'Top it. Pick up the butter knife.' },
  { id: 's14', name: 'Your turn', seconds: 4.5, from: [0.5, 0.54, 1.8], to: [0.5, 0.5, 1], caption: 'Your turn. Use the mouse, or turn on the camera and bake with your hands.' },
]
export const shots: Shot[] = written.map((s) => ({ ...s, ...(ready ? filed(s.id) : { file: '' }) }))
/** Seconds one shot takes to dissolve into the next. */
export const dissolve = 0.6
/** Seconds each shot's last frame is shown for when motion is reduced. */
export const hold = 1.6

/** Whether a visit opens with the film: once, when there is one (`ready`),
 *  or whenever it is asked for by address (`preview`); never when the
 *  address turns it off (`quiet`). */
export const opens = (seen: boolean, real: boolean, preview: boolean, quiet: boolean) =>
  preview || (real && !seen && !quiet)

export const film = (file: string) => /\.(webm|mp4)$/i.test(file)
export const length = (list: readonly Shot[] = shots) => list.reduce((sum, s) => sum + s.seconds, 0)

/** The steps a shot shows, in a list. */
export const stepsOf = (shot: Pick<Shot, 'step'>): Step[] => (shot.step ? [shot.step].flat() : [])

/** The shot showing at a time, and how far through it is (0 to 1). */
export function at(time: number, list: readonly Shot[] = shots) {
  let start = 0
  for (const [index, shot] of list.entries()) {
    if (time < start + shot.seconds || index === list.length - 1)
      return { shot, index, start, through: Math.min(1, Math.max(0, (time - start) / shot.seconds)) }
    start += shot.seconds
  }
  return undefined
}

/** Slow at both ends, as a camera on a head is. */
export const ease = (p: number) => p * p * (3 - 2 * p)

/** A frame that keeps the picture's edge off the screen. `shown` is how much
 *  of the picture's width and height the screen takes in at zoom 1: both 1
 *  when they have one shape, otherwise the screen crops one of them. */
export function inside([x, y, zoom]: Frame, shown: readonly [number, number] = [1, 1]): Frame {
  const z = Math.max(1, zoom),
    keep = (v: number, part: number) => Math.min(1 - part / z / 2, Math.max(part / z / 2, v))
  return [keep(x, shown[0]), keep(y, shown[1]), z]
}

/** Where a still is `through` its shot. */
export function look(shot: Shot, through: number, shown: readonly [number, number] = [1, 1]): Frame {
  const p = ease(through),
    a = inside(shot.from, shown),
    b = inside(shot.to, shown)
  // Zoom is eased in its logarithm, so a push-in keeps one pace.
  return inside([a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] * (b[2] / a[2]) ** p], shown)
}

/** That frame as a CSS transform of a picture centred on the screen and
 *  sized to cover it. */
export function transform([x, y, zoom]: Frame) {
  const pc = (v: number) => +((0.5 - v) * 100).toFixed(3)
  return `scale(${+zoom.toFixed(4)}) translate(${pc(x)}%, ${pc(y)}%)`
}
