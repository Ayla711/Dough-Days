import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { bakeShadow, metre, shadeHalf, shadowPatch, sun } from './props'
import {
  arrived,
  carried,
  chop,
  drawn,
  follow,
  measure,
  reach,
  rest,
  spreading,
  type Held,
  type Knife,
  type Pose,
} from './knife.ts'

// The bread knife and the spreading knife of the Finish step, picked up
// from the table like the rolling pin at Stretch.
//
// Each knife is loaded from the file named in `files`:
//
//   public/props/bread-knife.glb
//   public/props/spreading-knife.glb
//
// These are the kitchen scene's own knives, exported unchanged: each is what
// the scene's `knife()` builds (kitchen-studio/props.py on the branch
// backup/kitchen-studio-v14, at 0ca4178), called at the origin with no turn
// and exported alone with the scene's export settings. To take a newer
// model, replace the file; nothing else has to change. Should a file be
// missing or fail to load, a plain grey block of the same size and pose is
// drawn in its place (`standIn`).
//
// A file holds one knife as `knife()` builds it before the scene moves or
// turns it: glTF binary in metres, Y up, lying flat with
// its underside at Y = 0 and its rivets up, the heel of the blade (where it
// meets the handle) at the origin, the blade toward -X, the handle toward +X
// and the cutting edge toward +Z. The bread knife is 229 mm of blade and
// 143 mm of handle, the spreading knife 93 mm and 86 mm; the stand-ins are
// the same sizes in the same pose. The model brings flat colours only: the
// scene's ink lines and banded shading are drawn by its viewer, not kept in
// the file.
export const files: Record<Knife, string> = {
  bread: './props/bread-knife.glb',
  spreader: './props/spreading-knife.glb',
}
/** What the game has to know about a file beyond its bounding box, in the
 *  file's own metres: `heel` is the X where its blade begins (the scene's
 *  knives have it at the origin) and `flat` how high the middle of the
 *  blade's thickness lies above its underside. */
const fit: Record<Knife, { heel: number; flat: number }> = {
  bread: { heel: 0, flat: 0.0073 },
  spreader: { heel: 0, flat: 0.0073 },
}
/** The game works with a knife's tip toward +X. A file's knife is turned
 *  half round to that, rivets still up, which leaves its cutting edge
 *  toward -Z: `roll` is applied the other way round for it. */
const edgeSide = -1
/** Seconds a cut takes. */
const chopping = 0.42

const grey = (shade: number) => new T.MeshStandardMaterial({ color: shade, roughness: 0.7, side: T.DoubleSide })
/** A flat piece lying in the model's XZ plane: its outline as (x, z) points. */
function flatPiece(outline: [number, number][], thick: number, y: number, shade: number) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, z)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false })
  geometry.rotateX(Math.PI / 2)
  geometry.translate(0, y + thick, 0)
  return new T.Mesh(geometry, grey(shade))
}
/** A plain grey stand-in for a knife whose model has not been delivered:
 *  the real knife's size, lying as its file will, and nothing more. Not a
 *  finished model. */
function standIn(kind: Knife) {
  const knife = new T.Group()
  knife.name = 'stand-in ' + kind
  // Blade and handle lengths, and how far the blade's back and its edge are
  // from the middle line, as the scene's knives have them.
  const [blade, hand, back, front] = kind === 'bread' ? [0.229, 0.143, 0.0138, 0.0152] : [0.093, 0.086, 0.0099, 0.011],
    thick = 0.0152,
    handle = new T.Mesh(new T.BoxGeometry(hand, thick, 0.022), grey(0x777c84))
  handle.position.set(hand / 2, thick / 2, 0)
  const round = (back + front) / 2
  const steel = flatPiece(
    kind === 'bread'
      ? [
          [0, -back],
          [-blade * 0.86, -back],
          [-blade, 0],
          [-blade * 0.97, front * 0.64],
          [-blade * 0.85, front],
          [0, front],
        ]
      : [
          [0, -back],
          ...Array.from({ length: 9 }, (_, i): [number, number] => {
            const a = -Math.PI / 2 + (i * Math.PI) / 8
            return [round - blade - round * Math.cos(a), (front - back) / 2 + round * Math.sin(a)]
          }),
          [0, front],
        ],
    0.0026,
    fit[kind].flat - 0.0013,
    0xc3c7cc,
  )
  knife.add(handle, steel)
  return knife
}
/** The knife's model if it has been delivered, or its stand-in. */
async function load(kind: Knife) {
  try {
    return { model: (await new GLTFLoader().loadAsync(files[kind])).scene as T.Object3D, real: true }
  } catch {
    return { model: standIn(kind) as T.Object3D, real: false }
  }
}

type Tool = {
  /** Its place and heading on the table. */
  root: T.Group
  /** Raises its tip, and inside that turns its edge down. */
  lean: T.Group
  edge: T.Group
  shade: T.Group
  patch: ReturnType<typeof shadowPatch>
  /** The spread on the end of the spreading knife's blade. */
  dab?: T.Mesh
  /** Its handle's end and its tip, about its working point. */
  ends: [T.Vector3, T.Vector3]
  wide: number
  /** How long its blade is. */
  blade: number
  /** How high the middle of its blade lies when it is flat on the table. */
  rise: number
  real: boolean
}
async function tool(renderer: T.WebGLRenderer, kind: Knife): Promise<Tool> {
  const { model: file, real } = await load(kind)
  // Turned half round so its tip is toward +X, and brought to the table's size.
  const turn = new T.Group(),
    model = new T.Group()
  turn.rotation.y = Math.PI
  turn.add(file)
  model.add(turn)
  model.scale.setScalar(metre)
  model.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(model),
    m = measure(box.min.x, box.max.x, -fit[kind].heel * metre),
    rise = fit[kind].flat * metre,
    middle = (box.min.z + box.max.z) / 2
  let dab = file.getObjectByName('spread') as T.Mesh | undefined
  if (kind === 'spreader' && !dab) {
    // The model brings no spread of its own: a dab on the end of its blade.
    const reach = m.tip - m.blade
    dab = new T.Mesh(new T.SphereGeometry(1, 20, 10), new T.MeshStandardMaterial({ roughness: 0.35 }))
    dab.scale.set(reach * 0.3, 0.035, (box.max.z - box.min.z) * 0.36)
    dab.position.set(m.tip - reach * 0.42, rise + 0.03, middle).divideScalar(metre)
    dab.scale.divideScalar(metre)
    model.add(dab)
  }
  if (dab) {
    dab.material = new T.MeshStandardMaterial({ roughness: 0.35 })
    dab.visible = false
  }
  // The shadow is worked out from the model's outline, as the rolling pin's.
  const patch = shadowPatch(bakeShadow(renderer, model, shadeHalf.x, shadeHalf.z), shadeHalf.x, shadeHalf.z)
  // The bread knife turns about the middle of its edge, the spreading
  // knife about the end of its blade, both at the height of the blade.
  const pivot =
    kind === 'bread'
      ? new T.Vector3((m.blade + m.tip) / 2, rise, edgeSide > 0 ? box.max.z : box.min.z)
      : new T.Vector3(m.tip - (m.tip - m.blade) * 0.14, rise, middle)
  const root = new T.Group(),
    lean = new T.Group(),
    edge = new T.Group(),
    shade = new T.Group()
  model.position.sub(pivot)
  patch.position.set(-pivot.x, 0.004, -pivot.z)
  edge.add(model)
  lean.add(edge)
  root.add(lean)
  shade.add(patch)
  return {
    root,
    lean,
    edge,
    shade,
    patch,
    dab,
    ends: [new T.Vector3(m.handle - pivot.x, 0, middle - pivot.z), new T.Vector3(m.tip - pivot.x, 0, middle - pivot.z)],
    wide: box.max.z - box.min.z,
    blade: m.tip - m.blade,
    rise,
    real,
  }
}

/** Where the knives are kept and carried: the table's height, where the
 *  one on offer lies, how high above the table one in hand is carried, and
 *  where it waits when there is no pointer to follow. */
export type Table = {
  ground: number
  dock: { x: number; z: number; yaw: number }
  clear: number
  idle: { x: number; z: number }
}

/** The knives: their scene, drawn over the dough's with the same camera,
 *  and what the player does with them. Screen points are in pixels. */
export async function knives(renderer: T.WebGLRenderer, room: T.Texture | null, camera: () => T.Camera) {
  const scene = new T.Scene()
  const window = new T.DirectionalLight(0xffe8cc, 2.7)
  window.position.copy(sun)
  scene.add(window, new T.HemisphereLight(0xffe2bd, 0xf0a048, 1.7))
  scene.environment = room
  scene.environmentIntensity = 0.5
  const tools = { bread: await tool(renderer, 'bread'), spreader: await tool(renderer, 'spreader') }
  for (const t of Object.values(tools)) {
    t.root.visible = t.shade.visible = false
    scene.add(t.root, t.shade)
  }
  let out: Knife | null = null,
    held: Held = 'hands',
    table: Table = { ground: 0, dock: { x: 0, z: 0, yaw: 0 }, clear: 1, idle: { x: 0, z: 0 } },
    shown: Pose = rest(table.dock, 0),
    pointer: [number, number] | undefined,
    stroke: [number, number] | undefined,
    cut: { x: number; z: number; yaw: number; top: number; bottom: number; t: number } | undefined,
    touch: T.Vector3 | undefined,
    still = false
  const caster = new T.Raycaster(),
    level = new T.Plane(new T.Vector3(0, 1, 0)),
    hit = new T.Vector3()
  /** The table point under a screen point, at the height knives are carried. */
  function over(x: number, y: number): [number, number] {
    caster.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), camera())
    level.constant = -(table.ground + table.clear)
    const at = caster.ray.intersectPlane(level, hit)
    return at ? [at.x, at.z] : [table.idle.x, table.idle.z]
  }
  function goal(): Pose {
    if (!out || held === 'hands') return rest(table.dock, table.ground)
    if (cut) return chop(cut, cut.t)
    if (touch) return spreading(touch.x, touch.y, touch.z)
    const high = table.ground + table.clear,
      [x, z] = pointer ? over(...pointer) : [table.idle.x, table.idle.z]
    if (stroke && out === 'bread') return drawn(over(...stroke), [x, z], high)
    return carried(out, x, z, high)
  }
  function pose(p: Pose) {
    shown = p
    if (!out) return
    const t = tools[out],
      lift = Math.max(0, p.y - table.ground)
    // Flat, its underside is at the pose's height; on its edge, its edge is.
    t.root.position.set(p.x, p.y + t.rise * Math.cos(p.roll), p.z)
    t.root.rotation.y = -p.yaw
    t.lean.rotation.z = p.pitch
    t.edge.rotation.x = p.roll * edgeSide
    // Its shadow lies under it on the table, and is gone once it is lifted.
    t.shade.position.set(p.x, table.ground, p.z)
    t.shade.rotation.y = -p.yaw
    t.shade.visible = lift < 0.6
    t.patch.material.uniforms.axis.value.set(Math.cos(p.yaw), Math.sin(p.yaw))
    t.patch.material.uniforms.lift.value = lift * 4
  }
  /** Puts `kind` (or neither) on the table where `at` says. A knife in hand
   *  that is no longer the one on offer is put back. */
  function offer(kind: Knife | null, at: Table) {
    const moved =
      kind !== out ||
      at.ground !== table.ground ||
      Math.hypot(at.dock.x - table.dock.x, at.dock.z - table.dock.z) > 1e-3 ||
      at.dock.yaw !== table.dock.yaw
    table = at
    if (kind !== out) {
      held = 'hands'
      stroke = cut = touch = undefined
    }
    out = kind
    for (const [name, t] of Object.entries(tools)) t.root.visible = name === kind
    for (const t of Object.values(tools)) t.shade.visible = false
    // Lying on the table it is simply where it is kept, wherever that now is.
    if (moved && held === 'hands') pose(rest(at.dock, at.ground))
    still = false
  }
  function take() {
    if (!out || held === out) return false
    held = out
    still = false
    return true
  }
  function putDown() {
    if (held === 'hands') return false
    held = 'hands'
    stroke = cut = touch = undefined
    if (tools.spreader.dab) tools.spreader.dab.visible = false
    still = false
    return true
  }
  /** Whether a screen point is on the place where the knife on offer is
   *  kept: on the knife itself while it lies there. */
  function at(x: number, y: number) {
    if (!out) return false
    const t = tools[out],
      cam = camera(),
      { dock, ground } = table,
      cos = Math.cos(dock.yaw),
      sin = Math.sin(dock.yaw)
    const [a, b] = t.ends.map((end) => {
      const p = new T.Vector3(dock.x + end.x * cos - end.z * sin, ground, dock.z + end.x * sin + end.z * cos).project(cam)
      return [((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2]
    })
    const span = Math.hypot(b[0] - a[0], b[1] - a[1]) / t.ends[0].distanceTo(t.ends[1])
    return reach(x, y, a[0], a[1], b[0], b[1]) < Math.max(26, t.wide * span * 0.9)
  }
  /** Moves the shown knife on; says whether it is still moving. */
  function frame(dt: number) {
    if (!out || still) return false
    if (cut) {
      cut.t += dt / chopping
      // It stays down a moment while the pieces part, then is lifted out.
      if (cut.t > 1.25) cut = undefined
    }
    const to = goal(),
      slow = held === 'hands' ? 0.1 : cut ? 0.035 : 0.055
    pose(follow(shown, to, 1 - Math.exp(-dt / slow), held === 'hands' ? 0.8 : 0))
    if (!cut && arrived(shown, to)) {
      pose(to)
      still = true
    }
    return true
  }
  return {
    scene,
    offer,
    take,
    putDown,
    at,
    frame,
    held: () => held,
    out: () => out,
    /** How long the bread knife's blade is, in the table's units. */
    blade: () => tools.bread.blade,
    /** Whether the models are the real ones or their stand-ins. */
    real: () => ({ bread: tools.bread.real, spreader: tools.spreader.real }),
    /** A knife in a cut is in the bread; otherwise it is drawn over everything. */
    sunk: () => !!cut && cut.t < 1.1,
    /** The pointer the knife in hand follows. */
    point(x: number, y: number) {
      pointer = [x, y]
      if (held !== 'hands') still = false
    },
    /** A cut being drawn from this screen point to the pointer, or no longer. */
    draw(from?: [number, number]) {
      if (!from && !stroke) return
      stroke = from
      still = false
    },
    /** A cut made along the table line through (x, z): down it goes. */
    chop(line: { x: number; z: number; yaw: number; top: number; bottom: number }) {
      if (held !== 'bread') return
      stroke = undefined
      cut = { ...line, t: 0 }
      still = false
    },
    /** The spreading knife's blade on this point of a slice, or off it. */
    touch(at?: T.Vector3) {
      if (!at && !touch) return
      touch = held === 'spreader' ? at?.clone() : undefined
      still = false
    },
    /** What is on the spreading knife's blade: a spread's colour, or nothing. */
    dab(colour?: [number, number, number]) {
      const dab = tools.spreader.dab
      if (!dab) return
      dab.visible = !!colour && held === 'spreader'
      if (colour) (dab.material as T.MeshStandardMaterial).color.setRGB(...colour)
      still = false
    },
  }
}
