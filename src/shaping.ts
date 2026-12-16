import * as T from 'three'
import { floor, type buildLoaf } from './loaf'
import type { sculpt } from './sculpt'
import { form, measures, pull, unshaped, type Loaf, type Shaped } from './shape'

// The Shape step: the risen dough, tipped out of its bowl, is drawn toward
// the player across the table again and again. Each pull tightens its
// skin: the slack mound gathers into a smooth round or oval that stands
// tall. shape.ts has the loaf's form; this puts it under the pointer or
// the hand.

export function shaping(
  dough: ReturnType<typeof buildLoaf>,
  clay: ReturnType<typeof sculpt>,
  camera: T.Camera,
  /** Called whenever the dough is drawn tighter or changes kind. */
  tell: (s: Shaped) => void,
) {
  const { loaf } = dough,
    xyz = clay.rest
  let now = unshaped(),
    on = false,
    // How far the dough has been dragged along and tipped over by the
    // hand that is on it; it settles back when let go.
    drawn = 0
  const holds = new Map<number, { z: number }>()
  const ray = new T.Raycaster(),
    level = new T.Plane(new T.Vector3(0, 1, 0))

  /** Puts the dough in the shape it has now. `snap` when it is to be
   *  there at once instead of easing to it. */
  function shape(snap = false) {
    form(dough.unit, xyz, now.kind, now.tight)
    if (drawn > 0) {
      // Dragged, the dough's foot holds to the table and its top goes
      // with the hand: that drag is what tightens the skin.
      const high = measures(now.kind, now.tight)[1]
      for (let i = 0; i < xyz.length; i += 3) {
        const up = (xyz[i + 1] - floor) / high
        xyz[i + 2] += drawn * (0.25 + 0.75 * up)
        xyz[i + 1] = Math.max(floor, xyz[i + 1] - drawn * 0.12 * up * Math.max(0, -xyz[i + 2] + drawn))
      }
    }
    if (snap) clay.restore(xyz)
    else clay.wake()
  }
  /** The shape as saved, for Undo and Back; the dough's points are
   *  restored by whoever calls. */
  function set(s: Shaped) {
    now = { ...s }
    drawn = 0
    holds.clear()
    if (on) tell(now)
  }
  /** Begins the step: the dough slumps out of the bowl, slack. */
  function start() {
    now = { kind: now.kind, tight: 0 }
    drawn = 0
    loaf.rotation.y = 0
    shape()
    tell(now)
  }
  /** Changes the loaf being made; how tight it is drawn stays. */
  function make(kind: Loaf) {
    if (kind === now.kind) return
    now.kind = kind
    shape()
    tell(now)
  }
  function show(is: boolean) {
    on = is
    holds.clear()
    drawn = 0
  }
  function onTable(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera)
    return ray.ray.intersectPlane(level, new T.Vector3())
  }
  /** Starts a drag at the screen point (x, y), both 0 to 1. Says whether
   *  it took hold of the dough. */
  function begin(id: number, x: number, y: number) {
    const p = onTable(x, y)
    if (!on || holds.size || !p || !clay.cast(x, y)) return false
    holds.set(id, { z: p.z })
    return true
  }
  function move(id: number, x: number, y: number) {
    const h = holds.get(id),
      p = h && onTable(x, y)
    if (!h || !p) return
    const by = p.z - h.z
    h.z = p.z
    // Only a pull toward the player tightens; pushing back lets the dough
    // settle where it was.
    if (by > 0) {
      now.tight = Math.min(1, now.tight + by * pull)
      // A round turns under the hands as it is drawn in.
      if (now.kind === 'round') loaf.rotation.y += by * 0.5
    }
    drawn = Math.min(0.45, Math.max(0, drawn + by * 0.55))
    shape()
    tell(now)
  }
  function end(id: number) {
    if (!holds.delete(id)) return
    drawn = 0
    shape()
  }
  return {
    start,
    set,
    make,
    show,
    begin,
    move,
    end,
    holds,
    get now() {
      return now
    },
    copy: (): Shaped => ({ ...now }),
  }
}
