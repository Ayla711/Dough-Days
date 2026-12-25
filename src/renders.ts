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
  /** The baking step the shot shows: its number and name go before the
   *  caption, as the game's step bar has them. */
  step?: Step
}

/** True once the real renders are in: the film then opens the first visit. */
export const ready = false

// The opening film: morning light at the window, along the counter, the
// dough, then up to the view the game is played in.
export const shots: Shot[] = [
  { id: 's1', name: 'Window light', seconds: 3.5, file: '', from: [0.36, 0.2, 2.6], to: [0.4, 0.3, 2.3], title: 'Dough Days' },
  { id: 's2', name: 'Along the counter', seconds: 4, file: '', from: [0.72, 0.4, 2], to: [0.3, 0.42, 2] },
  { id: 's3', name: 'The dough', seconds: 3, file: '', from: [0.3, 0.4, 1.7], to: [0.24, 0.38, 2.2], caption: 'A ball of dough, and a morning to bake it.' },
  { id: 's4', name: 'To the worktop', seconds: 3.5, file: '', from: [0.4, 0.45, 1.6], to: [0.5, 0.5, 1] },
]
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
