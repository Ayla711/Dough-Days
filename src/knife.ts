// The knives of the Finish step (pure, tested): which one lies on the table
// to be picked up, and where the one in hand is from moment to moment.
// knives.ts loads and draws them; main.ts says what the player is doing.

/** The bread knife cuts the bake; the spreading knife spreads on its slices. */
export type Knife = 'bread' | 'spreader'
/** What the player holds at the Finish step. */
export type Held = Knife | 'hands'

/** The knife lying on the table for the player to pick up, if any: the bread
 *  knife while the bake is whole or being cut, the spreading knife once its
 *  pieces are laid out, and neither once they are on the plate. */
export function offered(now: { finish: boolean; laid: boolean; plated: boolean }): Knife | null {
  if (!now.finish || now.plated) return null
  return now.laid ? 'spreader' : 'bread'
}
/** What stays in hand when the game moves on: a knife that is no longer the
 *  one on offer goes back by itself. */
export function stays(held: Held, on: Knife | null): Held {
  return held === on ? held : 'hands'
}

/** Where a knife is. `x`, `y`, `z` is its working point on the table (the
 *  middle of the bread knife's edge, the end of the spreading knife's
 *  blade); `yaw` is the way its tip points over the table, from +x toward
 *  +z (toward the player); `pitch` raises its tip and `roll` turns its
 *  cutting edge down, a quarter turn standing it upright. */
export type Pose = { x: number; y: number; z: number; yaw: number; pitch: number; roll: number }

/** The way a knife in a right hand points: up the table and a little left. */
export const ready = -1.93

/** Lying flat where it is kept: `ground` is the table's height. */
export function rest(dock: { x: number; z: number; yaw: number }, ground: number): Pose {
  return { x: dock.x, y: ground, z: dock.z, yaw: dock.yaw, pitch: 0, roll: 0 }
}
/** In hand over the table point (x, z), `height` above nothing in particular:
 *  the bread knife half turned to its edge, the spreading knife flat with
 *  its handle a little raised. */
export function carried(kind: Knife, x: number, z: number, height: number): Pose {
  return kind === 'bread'
    ? { x, y: height, z, yaw: ready, pitch: 0, roll: 0.95 }
    : { x, y: height, z, yaw: ready, pitch: -0.24, roll: 0 }
}
/** The bread knife while a cut is being drawn from one table point to
 *  another: the hand draws it toward the end, so its tip trails back the
 *  way it came. A drag too short to have a direction leaves it as carried. */
export function drawn(from: [number, number], to: [number, number], height: number): Pose {
  const dx = from[0] - to[0],
    dz = from[1] - to[1],
    pose = carried('bread', to[0], to[1], height)
  if (Math.hypot(dx, dz) < 0.2) return pose
  return { ...pose, yaw: Math.atan2(dz, dx), roll: 1.2 }
}
/** A cut being made, `k` from 0 to 1: the knife stands on its edge along
 *  the cut, comes down from the crust (`top`) to the board (`bottom`) and
 *  saws back and forth a little less each time. */
export function chop(
  cut: { x: number; z: number; yaw: number; top: number; bottom: number },
  k: number,
): Pose {
  const t = Math.min(1, Math.max(0, k)),
    down = t * t * (3 - 2 * t),
    saw = 0.32 * Math.sin(t * 3 * Math.PI) * (1 - t)
  return {
    x: cut.x + saw * Math.cos(cut.yaw),
    y: cut.top + (cut.bottom - cut.top) * down,
    z: cut.z + saw * Math.sin(cut.yaw),
    yaw: cut.yaw,
    pitch: 0,
    roll: 1.38,
  }
}
/** The spreading knife's blade laid on a point of a slice. */
export function spreading(x: number, y: number, z: number): Pose {
  return { x, y, z, yaw: ready, pitch: -0.16, roll: 0.3 }
}

const turn = (from: number, to: number, k: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k
/** One step of the shown knife toward where it is wanted, `k` of the way
 *  (0 to 1). While it still has far to go it is carried up to `clear`
 *  above its goal, so it is lifted over to its place rather than slid. */
export function follow(shown: Pose, goal: Pose, k: number, clear = 0): Pose {
  const far = Math.hypot(goal.x - shown.x, goal.z - shown.z),
    y = goal.y + Math.min(clear, far * 0.55)
  return {
    x: shown.x + (goal.x - shown.x) * k,
    y: shown.y + (y - shown.y) * k,
    z: shown.z + (goal.z - shown.z) * k,
    yaw: turn(shown.yaw, goal.yaw, k),
    pitch: shown.pitch + (goal.pitch - shown.pitch) * k,
    roll: shown.roll + (goal.roll - shown.roll) * k,
  }
}
/** Whether the shown knife has all but reached its goal. */
export function arrived(shown: Pose, goal: Pose) {
  return (
    Math.hypot(goal.x - shown.x, goal.y - shown.y, goal.z - shown.z) < 0.004 &&
    Math.abs(Math.atan2(Math.sin(goal.yaw - shown.yaw), Math.cos(goal.yaw - shown.yaw))) < 0.004 &&
    Math.abs(goal.roll - shown.roll) < 0.004 &&
    Math.abs(goal.pitch - shown.pitch) < 0.004
  )
}

/** How far the screen point (px, py) is from the line between two others. */
export function reach(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax,
    dy = by - ay,
    t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(px - ax - dx * t, py - ay - dy * t)
}

/** A knife model's measurements along its length, in its own units: where
 *  its handle ends, where its blade begins and where its tip is. A model
 *  that doesn't say is taken to be handle for the first `grip` of its
 *  length. */
export function measure(min: number, max: number, grip: number, blade?: number, tip?: number) {
  const end = tip ?? max
  return { handle: min, blade: blade ?? min + (max - min) * grip, tip: end, long: end - min }
}
