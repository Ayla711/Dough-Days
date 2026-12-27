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

/** The kitchen's sets of things for a step of the bake, as the scene names
 *  them: what lies beside the dough changes between them. */
export type Setting = 'knead' | 'rise' | 'slice' | 'serve'

// What the scene puts where the game's own dough, bowl, board and plate go.
const stood = ['Knead', 'Rise', 'Bowl', 'Bread', 'Board', 'KnifeSlice', 'Plate', 'Tartine', 'Remainder']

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

/** Draws the kitchen on `canvas`, and what is in hand on `over`. Nothing
 *  shows until `ready`. */
export function kitchen(canvas: HTMLCanvasElement, over: HTMLCanvasElement, changed: () => void) {
  const still = canvas.getContext('2d')!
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
    aim = new T.Vector3(...centre)
  let cam: T.Camera = flat,
    wide = 1,
    setting: Setting = 'knead',
    hidden = new Set<string>(),
    held = new Map<string, T.Matrix4>(),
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
      toGame = new T.Matrix4().makeScale(1 / metre, 1 / metre, 1 / metre).multiply(
        new T.Matrix4().makeTranslation(-aim.x, -aim.y, -aim.z),
      )
    look.groups[key].traverse((o) => {
      if (o instanceof T.Mesh) shape.add(new T.Mesh(o.geometry.clone().applyMatrix4(toGame)))
    })
    return shape
  }

  /** Picks a thing of the scene's up: it leaves the room's picture and is
   *  drawn over the dough, moved by `to` (in the game's units, about the
   *  game's origin) from where it lies in the scene. Without `to` it is put
   *  back. */
  function hold(key: string, to?: T.Matrix4) {
    if (!to) {
      if (!held.delete(key)) return
      arrange()
      return
    }
    const was = held.get(key)
    if (!was) arrange()
    // The same move in the scene's metres about the game's origin there.
    const m = (was ?? new T.Matrix4()).copy(to)
    m.elements[12] *= metre
    m.elements[13] *= metre
    m.elements[14] *= metre
    m.premultiply(new T.Matrix4().makeTranslation(aim.x, aim.y, aim.z)).multiply(
      new T.Matrix4().makeTranslation(-aim.x, -aim.y, -aim.z),
    )
    held.set(key, m)
    lifted = true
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
      flat.left = from.left * metre
      flat.right = from.right * metre
      flat.top = from.top * metre
      flat.bottom = from.bottom * metre
      // Far enough back that nothing of the room is behind the camera.
      flat.position.copy(from.position).multiplyScalar(metre).add(aim).addScaledVector(back, 4)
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
      lens.position.copy(from.position).multiplyScalar(metre).add(aim)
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
      was = stale || lifted
    if (stale) {
      stale = false
      lifted = true
      for (const [key, part] of Object.entries(parts)) {
        const group = look.groups[key]
        group.visible = out(key, part.stage) && !held.has(key)
        group.matrixAutoUpdate = true
        group.updateMatrix()
      }
      if (!relit) look.relight(aim, Math.max(0.86, wide * 0.95))
      relit = true
      ink(scene, cam, aim, look.sunRay)
      canvas.width = over.width
      canvas.height = over.height
      still.drawImage(over, 0, 0)
    }
    if (lifted) {
      lifted = false
      // What is in hand, by itself; the room's light and shadows stay.
      for (const [key, part] of Object.entries(parts)) {
        const group = look.groups[key],
          to = held.get(key)
        group.visible = !!to && out(key, part.stage)
        if (to) {
          group.matrixAutoUpdate = false
          group.matrix.copy(to)
        }
      }
      if (held.size) ink(scene, cam, aim, look.sunRay)
      else renderer.clear()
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
  return { ready: ready.then(() => {}), set, view, draw, picture, canvas, part, hold, sun }
}
