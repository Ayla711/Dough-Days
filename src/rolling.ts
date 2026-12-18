import { handleEnd, pinSpace } from './worktop.ts'
import * as T from 'three'
import { floor, type buildLoaf } from './loaf.ts'
import type { sculpt } from './sculpt'
import type { props } from './props'
import { pin, pinPressure, roller, seat, settle, rollTo, press, steer, board } from './sheet.ts'

type Kit = Awaited<ReturnType<typeof props>>
type Point = { x: number; z: number }

export function rolling(
  dough: ReturnType<typeof buildLoaf>,
  clay: ReturnType<typeof sculpt>,
  camera: T.OrthographicCamera,
  kit: Kit,
  beforeStroke: () => void = () => {},
) {
  const xyz = clay.rest,
    lip = dough.lip.array as Float32Array
  const r = roller(),
    u = dough.material.uniforms
  const holds = new Map<number, Point>()
  const turn = () => dough.loaf.rotation.y
  let picking = false
  let active = false,
    travel = 0,
    spin = 0,
    stirred = false,
    worked = false
  const dockAngle = 1.06
  let space: ReturnType<typeof pinSpace> | undefined
  function resize(w: number, h: number) {
    space = pinSpace(w, h, w / (camera.right - camera.left), camera.top / (camera.top - camera.bottom))
  }
  // Invert the orthographic table projection at a fixed grip height. A
  // changing barrel height must never add movement to a stationary hand.
  function table(x: number, y: number, height: number) {
    return {
      x: camera.left + x * (camera.right - camera.left),
      z: (y * (camera.top - camera.bottom) - camera.top + height * 0.857) / 0.515,
    }
  }
  function dock() {
    // Keep the near handle in reach even with a tall phone crop.
    const span = camera.right - camera.left
    return table(
      Math.min(0.07, 0.225 - 1.25 / span),
      Math.max(0.68, 0.876 - 1.03 / (camera.top - camera.bottom)),
      pin.radius,
    )
  }
  function hitPin(x: number, y: number) {
    const p = table(x, y, pin.radius),
      home = dock()
    const dx = p.x - home.x,
      dz = p.z - home.z,
      c = Math.cos(dockAngle),
      s = Math.sin(dockAngle)
    return Math.abs(dx * c + dz * s) < handleEnd + 0.08 && Math.abs(dz * c - dx * s) < 0.62
  }
  function reseat() {
    holds.clear()
    worked = false
    if (active) settle(xyz, r, turn())
  }
  function take() {
    if (active) return
    active = true
    Object.assign(r, roller())
    reseat()
  }
  function putAway(now = false) {
    active = false
    holds.clear()
    if (now) travel = 0
  }
  function begin(id: number, x: number, y: number) {
    if (!active) return false
    const p = table(x, y, 0.72)
    holds.set(id, p)
    if (holds.size === 1) {
      picking = travel === 0 && hitPin(x, y)
      settle(xyz, r, turn())
      worked = false
    }
    return true
  }
  // Retain a drag's displacement instead of chasing a moving hit plane.
  // This also permits picking up either handle and interrupted short rolls.
  function move(id: number, x: number, y: number) {
    const prev = holds.get(id)
    if (!prev) return
    const p = table(x, y, 0.72)
    const dx = (p.x - prev.x) / holds.size,
      dz = (p.z - prev.z) / holds.size
    if (Math.hypot(dx, dz) < (worked ? 0.018 : 0.055)) return
    holds.set(id, p)
    if (picking) {
      if (p.x < -1.5 || p.z > 1.25) return
      picking = false
      return
    }
    const goalX = T.MathUtils.clamp(r.x + dx, -board.x, board.x)
    const goalZ = T.MathUtils.clamp(r.z + dz, -board.z, board.z)
    const distance = Math.hypot(goalX - r.x, goalZ - r.z)
    if (distance < 0.001) return
    if (!worked) {
      beforeStroke()
      // First contact compresses a tall ball into a thick round. Simply
      // picking up or parking the pin never changes the dough.

      // Establish the first axis before any pressure is applied.
      const direction = (goalZ - r.z) * r.ax - (goalX - r.x) * r.az < 0 ? -1 : 1
      r.ax = (direction * (goalZ - r.z)) / distance
      r.az = (-direction * (goalX - r.x)) / distance
      settle(xyz, r, turn())
      worked = true
    }
    // Steer in short arcs even on a sparse touch or camera event stream.
    const steps = Math.ceil(distance / 0.14)
    const mx = (goalX - r.x) / steps,
      mz = (goalZ - r.z) / steps
    for (let n = 0; n < steps; n++) {
      steer(r, mx, mz)
      if (r.level > 0.62) {
        // Compression follows distance, so a small nudge stays small.
        const depth = Math.min(r.level - 0.62, Math.hypot(mx, mz) * 1.45)
        press(xyz, 0, 0, depth, lip)
        settle(xyz, r, turn())
      }
      const x = r.x + mx,
        z = r.z + mz
      const to = space?.(x, z, r.ax, r.az, r.level) ?? { x, z }
      spin += ((to.z - r.z) * r.ax - (to.x - r.x) * r.az) / pin.radius
      rollTo(xyz, r, to.x, to.z, lip, turn())
    }
    stirred = true
    clay.wake()
  }
  function end(id: number) {
    if (!holds.delete(id) || holds.size || !worked) return
    for (let i = 0; i < 2; i++) clay.smooth(0.45)
    clay.wake()
    stirred = true
    settle(xyz, r, turn())
  }
  function frame(dt: number) {
    const before = travel
    travel = T.MathUtils.clamp(travel + ((active ? 1 : -1) * dt) / 0.38, 0, 1)
    const ease = travel * travel * (3 - 2 * travel)
    const home = dock(),
      x = home.x + (r.x - home.x) * ease,
      z = home.z + (r.z - home.z) * ease
    const delta = Math.atan2(r.az, r.ax) - dockAngle
    const angle = dockAngle + Math.atan2(Math.sin(delta), Math.cos(delta)) * ease
    if (active && !holds.size && Math.abs(seat(xyz, r, turn()) - r.level) > 0.001) settle(xyz, r, turn())
    const base = ease * r.level + 0.32 * Math.sin(Math.PI * travel)
    // Follow the near edge during pickup and parking. Guard the in-between
    // angles too, including after a resize with the pin still in hand.
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const pos = travel && space ? space(x, z, c, s, base, ease ** 4 * 4) : { x, z }
    if (active && travel === 1 && (pos.x !== r.x || pos.z !== r.z)) {
      r.x = pos.x
      r.z = pos.z
    }
    kit.lay(pos.x, pos.z, base, spin, angle)
    u.pinShade.value = kit.shade
    u.pinAxis.value.set(Math.cos(angle), Math.sin(angle))
    u.pinAt.value.set(pos.x, pos.z, floor + base, 1.5 * ease)
    return travel !== before
  }
  // Match the deforming skin to the same oriented cylinder as the solver.
  function fit() {
    if (!active || travel < 1) return
    const shown = dough.pos.array,
      cos = Math.cos(turn()),
      sin = Math.sin(turn())
    let pressed = false
    for (let i = 0; i < shown.length; i += 3) {
      const x = shown[i] * cos + shown[i + 2] * sin - r.x,
        z = -shown[i] * sin + shown[i + 2] * cos - r.z
      const across = z * r.ax - x * r.az
      if (Math.abs(across) >= pin.radius) continue
      const weight = pinPressure(x * r.ax + z * r.az)
      if (!weight) continue
      const cap = floor + r.level + pin.radius - Math.sqrt(pin.radius ** 2 - across ** 2)
      if (shown[i + 1] > cap) {
        shown[i + 1] += (cap - shown[i + 1]) * weight
        pressed = true
      }
    }
    if (pressed) {
      dough.pos.needsUpdate = true
      dough.geo.computeVertexNormals()
    }
  }
  function rolled() {
    const was = stirred
    stirred = false
    return was
  }
  return {
    resize,
    take,
    putAway,
    reseat,
    begin,
    move,
    end,
    frame,
    fit,
    rolled,
    holds,
    hitPin,
    out: () => active,
  }
}
