import * as T from 'three'
import { floor, type buildLoaf } from './loaf'
import type { sculpt } from './sculpt'
import type { props } from './props'
import { pin, roller, seat, settle, rollTo, press } from './sheet'

// The rolling pin at the Stretch step. It is brought over from the player's
// side of the table and laid across the dough; a drag rolls it away and
// back, and what it rolls over is pressed thinner and spreads (sheet.ts has
// the maths). It always lies along the table's width: turned the other way
// it would reach from the window to the table's front edge.

type Kit = Awaited<ReturnType<typeof props>>
/** Where the pin is: put away, on its way over, on the dough, on its way
 *  back. */
type State = 'away' | 'coming' | 'out' | 'going'
/** How far the middle of the pin may go: the table has room for its
 *  handles between the bowl and the cloth, and no further. */
const span = { left: -0.5, right: 0.55, far: -1.5, near: 1.65 }
/** Where it is laid down, and how high it is carried on its way. */
const landing = 0.15,
  carried = 0.5
/** A ball of dough is too tall to roll: the pin is pressed down on it as
 *  it is laid, until the dough stands no higher than this. */
const squat = 0.62
/** How fast it follows the pointer, in table units a second. */
const speed = 11

export function rolling(
  dough: ReturnType<typeof buildLoaf>,
  clay: ReturnType<typeof sculpt>,
  camera: T.OrthographicCamera,
  kit: Kit,
) {
  const xyz = clay.rest,
    shown = dough.pos.array as Float32Array,
    at = dough.material.uniforms.pinAt.value as T.Vector4,
    r = roller(0, landing),
    holds = new Map<number, { x: number; z: number; dx: number; dz: number }>(),
    ray = new T.Raycaster(),
    level = new T.Plane(new T.Vector3(0, 1, 0)),
    hit = new T.Vector3()
  let state: State = 'away',
    // How far along its way over or back it is, 0 to 1.
    way = 0,
    // Where on the dough its way over ends, or its way back begins.
    spot = landing,
    // The height its underside is drawn at, and how far it has turned.
    base = 0,
    spin = 0,
    stirred = false
  /** The table point far enough toward the player to be out of sight. */
  const offstage = () => -camera.bottom / 0.515 + 2.4
  const turn = () => dough.loaf.rotation.y
  /** The pointer's place on the table, at the height of the pin's middle. */
  function onTable(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera)
    level.constant = -(floor + r.level + pin.radius)
    return ray.ray.intersectPlane(level, hit)
  }
  /** Brings the pin over and lays it on the dough. */
  function take() {
    if (state === 'out' || state === 'coming') return
    if (state === 'away') {
      way = 0
      r.x = 0
      spot = landing
    }
    state = 'coming'
    holds.clear()
  }
  /** Takes it off the dough and away. `now` skips the journey. */
  function putAway(now = false) {
    holds.clear()
    if (state === 'away') return
    if (state === 'out') {
      way = 1
      spot = r.z
    }
    state = now ? 'away' : 'going'
    if (now) show()
  }
  /** Lays the pin afresh on the dough as it now is, after an undo. */
  function reseat() {
    holds.clear()
    if (state === 'out') settle(xyz, r, turn())
  }
  /** Starts a roll at the screen point (x, y), both 0 to 1: the pin goes
   *  to the pointer and then with it. */
  function begin(id: number, x: number, y: number) {
    // A drag begun while the pin is still on its way over takes hold of it
    // as soon as it is down.
    if (state !== 'out' && state !== 'coming') return false
    const p = onTable(x, y)
    if (!p) return false
    if (state === 'out') settle(xyz, r, turn())
    // Taken hold of, the pin doesn't jump: it keeps its place under the
    // pointer.
    const held = Math.abs(p.z - r.z) < pin.radius * 1.5 && Math.abs(p.x - r.x) < pin.half + 1.7
    holds.set(id, { x: p.x, z: p.z, dx: held ? r.x - p.x : 0, dz: held ? r.z - p.z : 0 })
    return true
  }
  function move(id: number, x: number, y: number) {
    const h = holds.get(id),
      p = h && onTable(x, y)
    if (!h || !p) return
    h.x = p.x
    h.z = p.z
  }
  function end(id: number) {
    if (!holds.delete(id) || holds.size) return
    // Dough has no sharp steps: what the pin's ends left rounds off.
    for (let i = 0; i < 2; i++) clay.smooth(0.5)
    clay.wake()
    settle(xyz, r, turn())
  }
  function show() {
    const on = state !== 'away'
    kit.scene.visible = on
    dough.material.uniforms.pinShade.value = on ? kit.shade : null
    kit.lay(r.x, state === 'out' ? r.z : glide(), base, spin)
    // The dough wears the pin's shadow once the pin is over it.
    at.set(r.x, state === 'out' ? r.z : glide(), floor + base, on ? 1.5 : 0)
  }
  /** Where along the table's depth the pin is on its way over or back. */
  function glide() {
    const e = 1 - (1 - way) ** 3
    return offstage() + (spot - offstage()) * e
  }
  /** Once a frame, before the dough eases toward its new shape. Returns
   *  whether anything moved. */
  function frame(dt: number) {
    if (state === 'away') return false
    let moving = false
    if (state === 'coming' || state === 'going') {
      way = Math.min(1, Math.max(0, way + (state === 'coming' ? dt : -dt) / 1.1))
      r.z = spot
      const top = seat(xyz, r, turn()),
        // Carried over above the dough, then set down on it.
        down = Math.min(1, Math.max(0, (way - 0.7) / 0.3))
      base = top + carried * (1 - down * down * (3 - 2 * down))
      spin = (glide() - spot) / pin.radius
      if (state === 'coming' && way >= 1) {
        spin = 0
        base = top
        if (top > squat) {
          // Set down on a ball, it is leant on until the ball is a thick
          // round of dough.
          const cos = Math.cos(turn()),
            sin = Math.sin(turn())
          press(xyz, r.x * cos - r.z * sin, r.x * sin + r.z * cos, dt * 2.2, dough.lip.array as Float32Array)
          clay.wake()
          stirred = true
        } else {
          state = 'out'
          settle(xyz, r, turn())
          base = r.level
        }
      } else if (state === 'going' && way <= 0) state = 'away'
      show()
      return true
    }
    if (holds.size) {
      // Two hands on it: it goes where the middle of them is.
      let tx = 0,
        tz = 0
      for (const h of holds.values()) {
        tx += (h.x + h.dx) / holds.size
        tz += (h.z + h.dz) / holds.size
      }
      tx = Math.min(span.right, Math.max(span.left, tx))
      tz = Math.min(span.near, Math.max(span.far, tz))
      const far = Math.hypot(tx - r.x, tz - r.z),
        step = Math.min(far, Math.max(speed * dt, far * (1 - Math.exp(-dt * 16))))
      if (far > 1e-4) {
        const was = r.z,
          gave = rollTo(
            xyz,
            r,
            r.x + ((tx - r.x) * step) / far,
            r.z + ((tz - r.z) * step) / far,
            dough.lip.array as Float32Array,
            turn(),
          )
        spin += (r.z - was) / pin.radius
        clay.wake()
        stirred ||= gave > 0
        moving = true
      }
    } else {
      // It rides on whatever the dough does under it.
      const top = seat(xyz, r, turn())
      if (Math.abs(top - r.level) > 1e-4) settle(xyz, r, turn())
    }
    const next = base + (r.level - base) * (1 - Math.exp(-dt * 20))
    if (Math.abs(next - base) > 1e-4) moving = true
    base = Math.abs(r.level - next) < 1e-3 ? r.level : next
    show()
    return moving
  }
  /** After the dough has eased a step: the dough shown never stands
   *  higher than the barrel lying on it. */
  function fit() {
    if (state !== 'out') return
    const cos = Math.cos(turn()),
      sin = Math.sin(turn()),
      r2 = pin.radius * pin.radius
    let pressed = false
    for (let i = 0; i < shown.length; i += 3) {
      const x = shown[i] * cos + shown[i + 2] * sin - r.x,
        z = -shown[i] * sin + shown[i + 2] * cos - r.z
      if (z * z >= r2 || Math.abs(x) > pin.half) continue
      const cap = floor + base + pin.radius - Math.sqrt(r2 - z * z)
      if (shown[i + 1] > cap) {
        shown[i + 1] = cap
        pressed = true
      }
    }
    if (pressed) {
      dough.pos.needsUpdate = true
      dough.geo.computeVertexNormals()
    }
  }
  /** Did rolling change the dough since this was last asked? */
  function rolled() {
    const was = stirred
    stirred = false
    return was
  }
  return {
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
    out: () => state === 'out' || state === 'coming',
    busy: () => state !== 'away',
  }
}
