import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { paint } from '../kitchen-studio/draw.js'
import { makeInk } from '../kitchen-studio/ink.js'
import { centre, metre, sun as lit } from './room.ts'

// The kitchen the game is played in is the 3D scene kept in kitchen-studio/
// (its models, materials and inked look are made there and only read here).
// The scene's own code paints and inks it (`paint`, `makeInk`), on a canvas
// of its own behind the dough's, from a camera that stands where the game's
// camera stands, so the game's table is the scene's worktop. The model and
// its list of parts are unpacked from the kit by scripts/kitchen.mjs.
//
// A thing of the scene's that the player picks up (the rolling pin) has to
// be drawn over the dough. So the kitchen is two pictures: the room as it
// stands, copied to `canvas` under the dough, and whatever is in hand,
// alone, on the scene's own canvas (`over`) above the dough.
//
// The player's dough is drawn here too, while it is raw: the game hands
// over its mesh as it stands (`mould`), and it is drawn with the material
// the scene gives its own dough and inked like everything else, alone, on
// a third picture (`mid`) that lies over the room and under the game's own
// canvas. The game then draws only what lies on the dough.

/** The kitchen's sets of things for a step of the bake, as the scene names
 *  them: what lies beside the dough changes between them. */
export type Setting = 'knead' | 'rise' | 'slice' | 'serve'

// The scene's own dough and bread, which stand where the player's go. Its
// bowl, board, knife and plate are what the player's dough and bread are
// put in and on.
const stood = ['Knead', 'Rise', 'Bread', 'Tartine', 'Remainder']

async function model(url: string) {
  const got = await fetch(url)
  if (!got.ok) throw new Error('No kitchen model at ' + url)
  let data = await got.arrayBuffer()
  const head = new Uint8Array(data, 0, 2)
  // Kept gzipped, unless the server has already unpacked it on the way.
  if (head[0] === 0x1f && head[1] === 0x8b)
    data = await new Response(
      new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer()
  return new GLTFLoader().parseAsync(data, '')
}

/** The mouth of a pot or bowl of the scene's: its middle and radius, in
 *  metres, and how far out its rim goes. */
export type Mouth = { x: number; y: number; z: number; r: number; rim: number }

/** The player's dough for the kitchen to draw: its points `xyz` in the
 *  game's units, moved by `to`; its triangles; `like`, the dough of the
 *  scene's whose material it is drawn with; and how far it has been
 *  stretched out, 0 to 1. */
export type Clay = { xyz: ArrayLike<number>; faces: T.BufferAttribute; to: T.Matrix4; like: string; stretch?: number }

/** Draws the kitchen on `canvas`, the player's dough on `mid`, and what is
 *  in hand on `over`. Nothing shows until `ready`. */
export function kitchen(canvas: HTMLCanvasElement, mid: HTMLCanvasElement, over: HTMLCanvasElement, changed: () => void) {
  const still = canvas.getContext('2d')!,
    middle = mid.getContext('2d')!
  const renderer = new T.WebGLRenderer({
    canvas: over,
    alpha: true,
    antialias: false,
    preserveDrawingBuffer: true,
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.BasicShadowMap
  const scene = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 40),
    lens = new T.PerspectiveCamera(30, 1, 0.01, 40),
    aim = new T.Vector3(...centre),
    // Covers the mouth of a pot the game's dough stands in, so that the
    // pot is drawn over the dough but its inside is not: a disc drawn into
    // the depth only, before the pot.
    unseen = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }),
    veil = new T.Mesh(new T.CircleGeometry(1, 96).rotateX(-Math.PI / 2), unseen),
    // The far half of the rim as well: dough that stands higher than the
    // rim hides it. A half ring, on the side away from the camera.
    brim = new T.Mesh(new T.BufferGeometry(), unseen)
  let brimmed = ''
  for (const m of [veil, brim]) {
    m.visible = false
    m.matrixAutoUpdate = false
    m.frustumCulled = false
    m.renderOrder = -1
    scene.add(m)
  }
  // The player's dough, in the scene's metres where it stands.
  let clay: T.Mesh<T.BufferGeometry, T.Material> | undefined,
    moulded = false,
    doughy = false
  const skins = new Map<string, T.Material>()
  let cam: T.Camera = flat,
    // Metres to one of the game's units.
    unit = metre,
    wide = 1,
    setting: Setting = 'knead',
    hidden = new Set<string>(),
    held = new Map<string, { to: T.Matrix4; mouth?: Mouth }>(),
    stale = true,
    lifted = true,
    relit = false,
    seen: number[] = [],
    last: { from: T.OrthographicCamera | T.PerspectiveCamera; w: number; h: number } | undefined,
    made: { parts: Record<string, { stage: string }>; look: ReturnType<typeof paint>; ink: ReturnType<typeof makeInk> } | undefined

  const ready = Promise.all([
    fetch('./kitchen/scene.json').then((r) => r.json()),
    model('./kitchen/stages.glb.gz'),
  ]).then(([meta, gltf]) => {
    const look = paint(gltf, meta, scene, renderer)
    made = { parts: meta.parts, look, ink: makeInk(renderer, look.focus, look.pixelSize) }
    if (look.sunRay.angleTo(new T.Vector3(...lit)) > 0.02)
      console.warn("The kitchen's light has moved: update `sun` in src/room.ts to", look.sunRay.toArray())
    arrange()
    changed()
    return made
  })

  /** A thing of the scene's by its name there, for the game to handle:
   *  its shape in the game's units about the game's origin (to work out a
   *  shadow from, or where it lies), read and never changed. */
  async function part(key: string) {
    const { look } = await ready
    const shape = new T.Group(),
      toGame = new T.Matrix4().makeScale(1 / unit, 1 / unit, 1 / unit).multiply(
        new T.Matrix4().makeTranslation(-aim.x, -aim.y, -aim.z),
      )
    look.groups[key].traverse((o) => {
      if (o instanceof T.Mesh) shape.add(new T.Mesh(o.geometry.clone().applyMatrix4(toGame)))
    })
    return shape
  }

  /** Hands the kitchen the player's dough as it stands now, to be drawn as
   *  the scene draws its own; without it, no dough is drawn here. */
  function mould(shape?: Clay) {
    if (!shape || !made) {
      if (doughy) {
        doughy = false
        middle.clearRect(0, 0, mid.width, mid.height)
      }
      return
    }
    const { xyz, faces, to, like } = shape,
      n = xyz.length / 3
    if (!clay || clay.geometry.getAttribute('position').count !== n) {
      if (clay) scene.remove(clay)
      const geo = new T.BufferGeometry(),
        uv = new Float32Array(n * 2)
      // The scene's dough shader takes the place of a point from where it
      // is; its picture of the skin is laid on from above.
      for (let i = 0; i < n; i++) {
        uv[2 * i] = xyz[3 * i] * 0.23
        uv[2 * i + 1] = xyz[3 * i + 2] * 0.23
      }
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
      geo.setAttribute('fold', new T.BufferAttribute(new Float32Array(n * 2), 2))
      geo.setIndex(faces)
      clay = new T.Mesh(geo, new T.MeshBasicMaterial())
      clay.frustumCulled = false
      clay.visible = false
      clay.receiveShadow = true
      scene.add(clay)
    }
    if (!skins.has(like)) {
      let skin: T.Material | undefined
      made.look.groups[like]?.traverse((o) => {
        const m = (o as T.Mesh).material as T.Material | undefined
        if (m && (m.defines?.RAW !== undefined || !skin)) skin = m
      })
      if (!skin) throw new Error('The kitchen has no dough called ' + like)
      skins.set(like, skin)
    }
    clay.material = skins.get(like)!
    clay.userData.key = like
    // The scene's dough carries how far each point was pinched in and
    // stretched out; the player's is the same all over.
    const fold = clay.geometry.getAttribute('fold') as T.BufferAttribute,
      slack = 1 - (shape.stretch ?? 0)
    if (fold.getY(0) !== slack) {
      for (let i = 0; i < n; i++) fold.setY(i, slack)
      fold.needsUpdate = true
    }
    const pos = clay.geometry.getAttribute('position') as T.BufferAttribute,
      out = pos.array as Float32Array,
      e = to.elements
    for (let i = 0; i < n * 3; i += 3) {
      const x = xyz[i],
        y = xyz[i + 1],
        z = xyz[i + 2]
      out[i] = aim.x + unit * (e[0] * x + e[4] * y + e[8] * z + e[12])
      out[i + 1] = aim.y + unit * (e[1] * x + e[5] * y + e[9] * z + e[13])
      out[i + 2] = aim.z + unit * (e[2] * x + e[6] * y + e[10] * z + e[14])
    }
    pos.needsUpdate = true
    clay.geometry.computeVertexNormals()
    moulded = doughy = true
  }

  /** Picks a thing of the scene's up: it leaves the room's picture and is
   *  drawn over the dough, moved by `to` (in the game's units, about the
   *  game's origin) from where it lies in the scene. Without `to` it is put
   *  back. With `mouth`, the thing is a pot the dough stands in: it stays
   *  in the room's picture, under the dough, and is drawn over the dough
   *  too, all but what is seen through its mouth. */
  function hold(key: string, to?: T.Matrix4, mouth?: Mouth) {
    if (!to) {
      if (!held.delete(key)) return
      arrange()
      return
    }
    const was = held.get(key)
    if (!was || !was.mouth !== !mouth) arrange()
    held.set(key, { to: (was?.to ?? new T.Matrix4()).copy(to), mouth })
    lifted = true
  }
  // A move in the game's units about its origin, as the same move in the
  // scene's metres about that place there.
  const there = new T.Matrix4()
  function inScene(to: T.Matrix4) {
    there.copy(to)
    there.elements[12] *= unit
    there.elements[13] *= unit
    there.elements[14] *= unit
    return there
      .premultiply(new T.Matrix4().makeTranslation(aim.x, aim.y, aim.z))
      .multiply(new T.Matrix4().makeTranslation(-aim.x, -aim.y, -aim.z))
  }

  /** Moves the game's table to another place in the scene: its origin at
   *  `where` there (metres, the scene as drawn), one unit `size` metres.
   *  Without them, back to the worktop. */
  function at(where: readonly number[] = centre, size = metre) {
    if (aim.x === where[0] && aim.y === where[1] && aim.z === where[2] && unit === size) return
    aim.set(where[0], where[1], where[2])
    unit = size
    seen = []
    arrange()
  }

  /** Where a thing of the scene's stands there, in metres: the box round
   *  it and, for a pot, the height of its floor in the middle and its
   *  mouth, both found by looking down into it. */
  async function stands(key: string) {
    const { look } = await ready
    const group = look.groups[key]
    group.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(group),
      mid = box.getCenter(new T.Vector3()),
      down = new T.Vector3(0, -1, 0),
      ray = new T.Raycaster(),
      high = (z: number) => {
        ray.set(new T.Vector3(mid.x, box.max.y + 1, mid.z + z), down)
        return ray.intersectObject(group, true)[0]?.point.y ?? box.min.y
      }
    // Toward the player from the middle, the surface climbs from the floor
    // to the rim: the mouth ends where it is first as high as it gets.
    const reach = (box.max.z - box.min.z) / 2,
      heights: number[] = []
    for (let z = 0; z < reach; z += 0.0005) heights.push(high(z))
    const top = Math.max(...heights),
      edge = heights.findIndex((h) => h > top - 0.003)
    const mouth: Mouth = { x: mid.x, y: top - 0.003, z: mid.z, r: Math.max(0, edge - 2) * 0.0005, rim: reach }
    /** How high the thing is under a point above it, if it is there. */
    const under = (x: number, z: number) => {
      ray.set(new T.Vector3(x, box.max.y + 1, z), down)
      return ray.intersectObject(group, true)[0]?.point.y
    }
    // `inside` is how high its inner surface is, every half millimetre out
    // from the middle to the rim.
    return { box, floor: heights[0], mouth, inside: heights.slice(0, edge + 1), under }
  }

  /** How high the scene stands under a point, in metres: the top of whatever
   *  of it is out there (not what is in hand), looking down from above the
   *  work. Checks that the dough stands on what is drawn under it. */
  function below(x: number, z: number) {
    if (!made) return undefined
    const ray = new T.Raycaster(new T.Vector3(x, 1.25, z), new T.Vector3(0, -1, 0))
    let top: number | undefined
    for (const [key, part] of Object.entries(made.parts)) {
      if (!out(key, part.stage) || (held.has(key) && !held.get(key)!.mouth)) continue
      const group = made.look.groups[key]
      group.updateMatrixWorld(true)
      const hit = ray.intersectObject(group, true)[0]
      if (hit && (top === undefined || hit.point.y > top)) top = hit.point.y
    }
    return top
  }

  const out = (key: string, stage: string) =>
    (stage === 'fixed' || stage === setting) && !stood.includes(key) && !hidden.has(key)
  function arrange() {
    relit = false
    stale = true
  }

  /** Which of the scene's sets is out, and which of its things are put away
   *  (by the scene's own names) because the game is showing its own. */
  function set(next: Setting, away: string[] = []) {
    if (next === setting && away.length === hidden.size && away.every((k) => hidden.has(k))) return
    setting = next
    hidden = new Set(away)
    arrange()
  }

  /** Stands the kitchen's camera where `from`, a camera of the game looking
   *  at the dough's place on the table, stands; `w` by `h` is the window. */
  function view(from: T.OrthographicCamera | T.PerspectiveCamera, w: number, h: number) {
    from.updateMatrixWorld()
    const now = [w, h, devicePixelRatio, ...from.projectionMatrix.elements, ...from.matrixWorld.elements]
    if (now.every((v, i) => v === seen[i])) return
    seen = now
    last = { from, w, h }
    stand(from, w, h, Math.min(2, devicePixelRatio, Math.sqrt(2560000 / (w * h))))
  }
  function stand(from: T.OrthographicCamera | T.PerspectiveCamera, w: number, h: number, ratio: number) {
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    const back = new T.Vector3(0, 0, 1).applyQuaternion(from.quaternion)
    if (from instanceof T.OrthographicCamera) {
      cam = flat
      flat.left = from.left * unit
      flat.right = from.right * unit
      flat.top = from.top * unit
      flat.bottom = from.bottom * unit
      // Far enough back that nothing of the room is behind the camera.
      flat.position.copy(from.position).multiplyScalar(unit).add(aim).addScaledVector(back, 4)
      flat.updateProjectionMatrix()
      wide = Math.max(flat.right - flat.left, flat.top - flat.bottom)
    } else {
      cam = lens
      lens.fov = from.fov
      lens.aspect = from.aspect
      if (from.view?.enabled) {
        const v = from.view
        lens.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height)
      } else lens.clearViewOffset()
      lens.position.copy(from.position).multiplyScalar(unit).add(aim)
      lens.updateProjectionMatrix()
      wide =
        2 * lens.position.distanceTo(aim) * Math.tan(T.MathUtils.degToRad(lens.fov / 2)) * Math.max(1, lens.aspect)
    }
    cam.quaternion.copy(from.quaternion)
    cam.updateMatrixWorld()
    relit = false
    stale = true
  }

  /** Draws the kitchen again if anything about it has changed. */
  function draw() {
    if (!made) return false
    const { parts, look, ink } = made,
      was = stale || lifted || moulded
    if (clay) clay.visible = false
    if (stale) {
      stale = false
      lifted = true
      // Seen from somewhere else, the dough is drawn again too.
      moulded = doughy
      for (const [key, part] of Object.entries(parts)) {
        const group = look.groups[key]
        group.visible = out(key, part.stage) && !(held.has(key) && !held.get(key)!.mouth)
        group.matrixAutoUpdate = true
        group.updateMatrix()
        group.renderOrder = 0
      }
      if (!relit) look.relight(aim, Math.max(0.86, wide * 0.95))
      relit = true
      ink(scene, cam, aim, look.sunRay)
      canvas.width = over.width
      canvas.height = over.height
      still.drawImage(over, 0, 0)
    }
    if (moulded && clay) {
      moulded = false
      lifted = true
      // The player's dough, by itself.
      for (const key of Object.keys(parts)) look.groups[key].visible = false
      clay.visible = true
      ink(scene, cam, aim, look.sunRay)
      clay.visible = false
      mid.width = over.width
      mid.height = over.height
      middle.drawImage(over, 0, 0)
    }
    if (lifted) {
      lifted = false
      // What is in hand, by itself; the room's light and shadows stay.
      for (const [key, part] of Object.entries(parts)) {
        const group = look.groups[key],
          hand = held.get(key)
        group.visible = !!hand && out(key, part.stage)
        if (hand) {
          group.matrixAutoUpdate = false
          group.matrix.copy(inScene(hand.to))
          // Other things in hand are drawn before the disc over a mouth.
          group.renderOrder = hand.mouth ? 0 : -2
          if (hand.mouth && group.visible) {
            const { x, y, z, r } = hand.mouth
            veil.visible = brim.visible = true
            veil.matrix.copy(group.matrix).multiply(new T.Matrix4().makeTranslation(x, y, z))
            const rim = hand.mouth.rim,
              mid = new T.Vector3().setFromMatrixPosition(veil.matrix),
              turn = Math.atan2(cam.position.x - mid.x, cam.position.z - mid.z)
            if (brimmed !== r + ' ' + rim) {
              brimmed = r + ' ' + rim
              brim.geometry.dispose()
              brim.geometry = new T.RingGeometry(r * 0.98, rim + 0.002, 96, 1, 0, Math.PI).rotateX(-Math.PI / 2)
            }
            brim.matrix.copy(veil.matrix).multiply(new T.Matrix4().makeRotationY(turn))
            veil.matrix.scale(new T.Vector3(r, 1, r))
            veil.matrixWorldNeedsUpdate = brim.matrixWorldNeedsUpdate = true
          }
        }
      }
      if (held.size) ink(scene, cam, aim, look.sunRay)
      else renderer.clear()
      veil.visible = brim.visible = false
    }
    return was
  }

  /** The kitchen from another camera of the game's, as a picture `w` by
   *  `h` on `into` (the close-up cards' view from the front). The game's own
   *  view is put back before anything is shown. */
  function picture(from: T.OrthographicCamera | T.PerspectiveCamera, w: number, h: number, into: HTMLCanvasElement) {
    if (!made) return false
    from.updateMatrixWorld()
    stand(from, w, h, 1)
    draw()
    into.width = w
    into.height = h
    into.getContext('2d')!.drawImage(canvas, 0, 0)
    seen = []
    if (last) view(last.from, last.w, last.h)
    draw()
    return true
  }

  /** Where the scene's light comes from, in the game's directions too. */
  const sun = ready.then(({ look }) => look.sunRay.clone())
  return { ready: ready.then(() => {}), set, view, draw, picture, canvas, mid, over, part, hold, mould, at, stands, below, sun }
}
