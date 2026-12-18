import * as T from 'three'
import { floor, type buildLoaf } from './loaf.ts'
import { easeDough, type sculpt } from './sculpt.ts'
import { creaseMesh } from './crease.ts'
import { sheer, torn } from './sheet.ts'
import {
  carry,
  due,
  foldAll,
  gap,
  log,
  measure,
  showing,
  unfolded,
  type Fold,
  type Move,
  type Strip,
  rollRadius,
  stackHeight,
} from './fold.ts'

// The Fold & roll step: the filled sheet is folded in three like a letter,
// pressed, rolled up toward the player and tucked into a smooth log. fold.ts
// has the maths; this puts it under the pointer or the hand. What a drag
// does is whichever move is due.

/** How far the folding has got, and whether the finished roll has been
 *  tucked into one smooth piece of dough. */
export type Folded = Fold & { log: boolean }
export const notFolded = (): Folded => ({ ...unfolded(), log: false })

type Hold = {
  move: Move
  /** Where the drag began on the table, and how far the move had gone. */
  x: number
  z: number
  from: number
  /** How far from the fold line the dough was taken hold of. */
  grip: number
}
/** A move let go part way falls to one side or the other. */
type Settle = { move: Move; to: number }

export function folding(
  dough: ReturnType<typeof buildLoaf>,
  clay: ReturnType<typeof sculpt>,
  camera: T.Camera,
  /** Called whenever the folding moves on: for the words on screen, the
   *  sprinkles lying on the sheet, and the puff of flour as it is tucked. */
  tell: (f: Folded, tucked: boolean) => void,
) {
  const { loaf, material } = dough,
    u = material.uniforms,
    xyz = clay.rest
  // The sheet lying flat, square to the table, as it was when folding began.
  let flat = new Float32Array(xyz.length),
    m: Strip = measure(flat),
    turn = 0,
    f = notFolded(),
    on = false,
    settle: Settle | undefined,
    wait = 0
  const out = new Float32Array(xyz.length)
  const holds = new Map<number, Hold>()
  const ray = new T.Raycaster(),
    level = new T.Plane(new T.Vector3(0, 1, 0))

  /** From the dough's own space to the table's, or back. */
  function spin(from: ArrayLike<number>, to: Float32Array, by: number) {
    const cos = Math.cos(by),
      sin = Math.sin(by)
    for (let i = 0; i < from.length; i += 3) {
      const x = from[i],
        z = from[i + 2]
      to[i] = x * cos + z * sin
      to[i + 1] = from[i + 1]
      to[i + 2] = -x * sin + z * cos
    }
  }
  // Keep undo snapshots and the later proofing mesh at their original size.
  // The temporary geometry starts with those same vertices, then contains
  // the extra samples needed to follow the tight turns.
  function prepareCreases() {
    const detail = creaseMesh(dough.geo, flat, m)
    const extra = detail.flat.subarray(flat.length)
    const pos = detail.geometry.getAttribute('position') as T.BufferAttribute
    const shown = (pos.array as Float32Array).subarray(flat.length)
    const target = new Float32Array(extra.length), speed = target.slice(), bent = target.slice()
    loaf.geometry = detail.geometry
    return {
      bend(snap: boolean) {
        foldAll(extra, bent, m, f)
        spin(bent, target, -turn)
        if (snap) {
          speed.fill(0)
          shown.set(target)
        }
      },
      sync(dt: number) {
        pos.array.set(dough.pos.array)
        easeDough(dt, target, shown, speed)
        pos.needsUpdate = true
        detail.geometry.computeVertexNormals()
        detail.geometry.computeBoundingSphere()
      },
    }
  }
  let creases: ReturnType<typeof prepareCreases> | undefined
  function releaseCreases() {
    if (!creases) return
    loaf.geometry.dispose()
    loaf.geometry = dough.geo
    creases = undefined
  }
  function sync(dt: number) {
    creases?.sync(dt)
  }

  /** Sets the dough's look to how far the folding has gone. */
  function look() {
    const folded = on && !f.log
    // Paste goes with the dough, not the table, once it is being folded.
    u.smearFlat.value = folded ? 1 : 0
    u.flaps.value.set(m.xa, m.xb, f.left * Math.PI, f.right * Math.PI)
    u.flapReach.value = folded ? m.xa - m.x0 : 0
    u.flapBend.value.set(gap / 2 + m.thick / 2, m.thick + gap)
    if (!on) return
    // The finished log is plain dough again, not a sheet with thin places.
    u.wear.value.set(f.log ? 0 : torn, f.log ? 0 : sheer)
    let high = floor
    for (let i = 1; i < xyz.length; i += 3) high = Math.max(high, xyz[i])
    // The table's shade climbs the dough by how much of it lies there: the
    // layers folded so far or the roll, not a third held up in the air,
    // which would put the whole sheet in shade while it is being folded.
    let lying = m.thick * (1 + f.left ** 6 + f.right ** 6)
    if (f.roll > 0) lying = Math.max(lying, 2 * rollRadius(f.roll * (m.z1 - m.z0), stackHeight(m, f.press)))
    if (f.log) lying = high - floor
    u.band.value = Math.min(0.58, Math.max(0.05, lying * 0.36))
  }
  /** Bends the dough to where the folding has got to. */
  function shape(snap = false) {
    if (f.log) {
      releaseCreases()
      log(dough.unit, out, m)
    } else {
      foldAll(flat, out, m, f)
      creases?.bend(snap)
    }
    spin(out, xyz, -turn)
    if (snap) clay.restore(xyz)
    else clay.wake()
    look()
    tell(f, false)
  }
  /** Begins the step on the sheet as Fill left it. */
  function start() {
    turn = loaf.rotation.y
    flat = new Float32Array(xyz.length)
    spin(xyz, flat, turn)
    m = measure(flat)
    const at = dough.laid.array as Float32Array
    for (let i = 0; i < flat.length; i += 3) {
      at[i] = flat[i]
      at[i + 1] = flat[i + 2]
      at[i + 2] = dough.unit[i + 1] > 0 ? 1 : 0
    }
    dough.laid.needsUpdate = true
    f = notFolded()
    releaseCreases()
    creases = prepareCreases()
    creases.bend(true)
    settle = undefined
    holds.clear()
    look()
    tell(f, false)
  }
  /** Puts the folding back to how it was saved, for Undo and Back. The
   *  dough's points are restored with it by whoever calls. */
  function set(to: Folded) {
    f = { ...to }
    if (on && !f.log) {
      creases ??= prepareCreases()
      creases.bend(true)
      sync(0)
    } else releaseCreases()
    settle = undefined
    holds.clear()
    look()
    tell(f, false)
  }
  function show(is: boolean) {
    on = is
    if (!is) releaseCreases()
    holds.clear()
    settle = undefined
    look()
  }
  function onTable(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera)
    level.constant = 0
    return ray.ray.intersectPlane(level, new T.Vector3())
  }
  /** Starts a drag at the screen point (x, y), both 0 to 1. Says whether
   *  it took hold of the dough. */
  function begin(id: number, x: number, y: number) {
    const move = due(f)
    if (!on || f.log || settle || !move || holds.size) return false
    const hit = clay.cast(x, y),
      p = onTable(x, y)
    if (!hit || !p) return false
    // A third is folded by its edge: the nearer the fold line it is held,
    // the less the hand has to travel.
    const third = m.xa - m.x0,
      past = move === 'left' ? m.xa - hit.point.x : hit.point.x - m.xb
    holds.set(id, {
      move,
      x: p.x,
      z: p.z,
      from: f[move],
      grip: Math.min(third, Math.max(third * 0.4, past)),
    })
    return true
  }
  function move(id: number, x: number, y: number) {
    const h = holds.get(id),
      p = h && onTable(x, y)
    if (!h || !p) return
    let to = f[h.move]
    if (h.move === 'left' || h.move === 'right') {
      // The held edge follows the hand over the fold line.
      const dx = h.move === 'left' ? p.x - h.x : h.x - p.x
      to = Math.acos(Math.min(1, Math.max(-1, 1 - dx / h.grip))) / Math.PI
    } else if (h.move === 'press') {
      to = Math.min(1, f.press + Math.hypot(p.x - h.x, p.z - h.z) * 0.35)
      h.x = p.x
      h.z = p.z
    } else to = Math.min(1, Math.max(0, h.from + (p.z - h.z) / ((m.z1 - m.z0) * 0.55)))
    if (to === f[h.move]) return
    f[h.move] = to
    shape()
  }
  function end(id: number) {
    const h = holds.get(id)
    if (!h) return
    holds.delete(id)
    const v = f[h.move]
    // A third let go on its way over falls the rest of the way, or back.
    if (h.move === 'left' || h.move === 'right') settle = { move: h.move, to: v >= 0.5 ? 1 : 0 }
    else if (v >= 0.9) settle = { move: h.move, to: 1 }
  }
  /** Once a frame. A hand held on the stack keeps pressing it; a third let
   *  go falls; a roll rolled all the way is tucked into a log. */
  function frame(dt: number) {
    if (!on || f.log) return
    let moved = false
    for (const h of holds.values())
      if (h.move === 'press' && f.press < 1) {
        f.press = Math.min(1, f.press + dt * 1.1)
        moved = true
        if (f.press >= 1) holds.clear()
      }
    if (settle) {
      const v = f[settle.move],
        step = dt * (settle.move === 'roll' ? 1.2 : 2.6 + 3 * Math.abs(v - 0.5))
      f[settle.move] = settle.to > v ? Math.min(settle.to, v + step) : Math.max(settle.to, v - step)
      if (f[settle.move] === settle.to) settle = undefined
      moved = true
    }
    if (moved) shape()
    // The finished roll is seen for a moment, then tucked: it becomes one
    // smooth piece of dough, seam down.
    if (f.roll >= 1 && !settle) wait += dt
    else wait = 0
    if (wait > 0.45) {
      wait = 0
      f.log = true
      holds.clear()
      shape(true)
      tell(f, true)
    }
  }
  /** Where a sprinkle lying on the flat sheet at (x, y, z) is now, and how
   *  much of it still shows. */
  function place(x: number, y: number, z: number): [number, number, number, number] {
    if (!on || f.log) return [x, y, z, on ? 0 : 1]
    const p = carry(m, f, x, y, z)
    return [p[0], p[1], p[2], showing(m, f, x)]
  }
  return {
    start,
    sync,
    set,
    show,
    begin,
    move,
    end,
    frame,
    place,
    holds,
    get strip() { return m },
    /** The middle of the dough on the table, for the puff of flour. */
    get middle() {
      return (m.xa + m.xb) / 2
    },
    get now() {
      return f
    },
    copy: (): Folded => ({ ...f }),
  }
}
