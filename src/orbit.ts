import * as T from 'three'
// Look-around camera: the player circles the counter (yaw) and tilts the view
// (pitch) around the dough, which always stays at the world origin.
export const home = new T.Vector3(0, 5.15, 8.57)
export const limits = { yaw: 1.1, up: 0.45, down: 0.3 }
const base = new T.Spherical().setFromVector3(home)

export function orbit() {
  const goal = { yaw: 0, pitch: 0 },
    now = { yaw: 0, pitch: 0 }
  // Drag in screen pixels, as if grabbing the counter: dragging right spins it
  // to the right, dragging down tips it toward you to look from above.
  function drag(dx: number, dy: number) {
    goal.yaw = clamp(goal.yaw - dx * 0.006, -limits.yaw, limits.yaw)
    goal.pitch = clamp(goal.pitch + dy * 0.004, -limits.down, limits.up)
  }
  function reset() {
    goal.yaw = goal.pitch = 0
  }
  // Ease the shown view toward the goal; returns true while it still moves.
  function step(dt: number) {
    const k = dt <= 0 ? 1 : 1 - Math.exp(-dt * 14)
    let moving = false
    for (const key of ['yaw', 'pitch'] as const) {
      const d = goal[key] - now[key]
      now[key] = Math.abs(d) < 1e-4 ? goal[key] : now[key] + d * k
      if (now[key] !== goal[key]) moving = true
    }
    return moving
  }
  function place(camera: T.Camera) {
    camera.position.copy(pose(now.yaw, now.pitch))
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
  }
  return { goal, now, drag, reset, step, place }
}

export function pose(yaw: number, pitch: number, out = new T.Vector3()) {
  const s = base.clone()
  s.theta += yaw
  s.phi = clamp(s.phi - pitch, 0.2, 1.45)
  return out.setFromSpherical(s)
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v))
}
