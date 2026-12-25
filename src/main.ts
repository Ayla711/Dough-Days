import { biteEdge, bitePressure, crustOffset, nextBite, remains, tornEdge, tornMaterial, noBite, type Bite } from './bites.ts'
import { garnishLayer, accents, type Accent } from './garnish.ts'
import { sharePhoto } from './share'
import { arrangement, stylePlate, type Layout, type Placement } from './plating.ts'
import { boardFrame, boardSlope, plateFrame } from './worktop.ts'
import { bowlScale, bowlX, bowlY } from './bowl.ts'
import { frameKitchen } from './framing'
import './style.css'
import { background } from './calendar.ts'
import { kitchenPicker } from './kitchen'
import { windowWeather } from './weather'
import * as T from 'three'
import { buildLoaf } from './loaf'
import { secondDough } from './second'
import { sculpt, type Tool } from './sculpt'
import { cameraInput, type Hand } from './track'
import { Gesture, turn } from './gesture'
import { Gesture2, label, type Reading } from './gesture2'
import { Grips, Swipe, act, actNames, tips, type Act } from './moves'
import {
  mount,
  el,
  button,
  drawSteps,
  markSteps,
  guidance,
  drawKinds,
  toast,
  modal,
  byTouch,
} from './view'
import {
  flow,
  timed,
  canSkip,
  canGoBack,
  snapshotFor,
  newRecipe,
  recipeName,
  type Step,
  type Flavour,
} from './flow'
import { flavours } from './flavour'
import {
  powders,
  glazes,
  maxCuts,
  cutPoints,
  resample,
  pathLength,
  cutVerdict,
  garnishPhoto,
  spreads as toppings,
  fruits,
  type Powder,
  type Glaze,
  type Spread as Topping,
  type Fruit,
} from './topping.ts'
import { icon } from './art'
import { proofBowl, fitInBowl, settle, tent } from './proof'
import { effects } from './feel'
import { stoneware, plate, plateSize, seat, well } from './plate'
import { boardBounds, cutGap, serving } from './serving'
import { board } from './board'
import { fermentation } from './ferment.ts'
import { interior, fillingMap } from './interior.ts'
import { bottomAt, section, inside, sectionGrid, type Section } from './section.ts'
import { cutSurface } from './cutSurface'
import { boardLight, samples, type Remainder } from './boardLight'
import { daub, type Daub } from './daub'
import {
  cutAlong,
  outline,
  room as cutRoom,
  mostCuts,
  type Cut,
} from './slice.ts'
import { closeUp } from './card'
import { pot, potSize, floor as potFloor, inside as potInside, deep as potDeep } from './pot'
import { add, all, put, thumbCrop, freshName, type Bake } from './bakery.ts'
import { store, stored, forget, usable, reminder, type Progress } from './progress.ts'
import { shelf } from './shelf'
import { stretching, type Move, type Report } from './stretch'
import { filling } from './filling'
import { folding, type Folded } from './folding'
import { due } from './fold'
import { shaping } from './shaping'
import { rolling } from './rolling'
import { baskets, form, measures, nest, taut, type Loaf, type Shaped } from './shape'
import { basket } from './basket'
import {
  sprinkles,
  spreads,
  fillers,
  mayAdd,
  maxSprinkles,
  noFilling,
  type Filling,
  type Sprinkle,
  type Spread,
} from './fill'

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
if (
  !canvas.getContext('webgl2', {
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  })
) {
  document.getElementById('ui')!.innerHTML =
    '<dialog class="paper" open style="top:30%"><h1>Dough Days needs WebGL 2</h1>Turn on hardware acceleration or try a current version of Chrome or Safari, then reload.</dialog>'
  throw new Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
})
let dirty = true
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.01, 100)

const dough = buildLoaf()
new T.TextureLoader().load('./crust.webp', (skin) => {
  skin.wrapS = skin.wrapT = T.RepeatWrapping
  skin.colorSpace = T.NoColorSpace
  skin.anisotropy = 4
  dough.material.uniforms.skin.value = skin
  dough.material.uniforms.skinned.value = 1
  dirty = true
})
new T.TextureLoader().load('./cut.webp', (bloom) => {
  // Laid along a cut: repeats down its length, runs once from bank to bank.
  bloom.wrapS = T.MirroredRepeatWrapping
  bloom.colorSpace = T.NoColorSpace
  bloom.anisotropy = 8
  dough.material.uniforms.bloom.value = bloom
  dough.material.uniforms.bloomed.value = 1
  dirty = true
})
new T.TextureLoader().load('./crumb.webp', (soft) => {
  // The crumb on a cut face; mirrored so the repeat has no seam.
  soft.wrapS = soft.wrapT = T.MirroredRepeatWrapping
  soft.colorSpace = T.NoColorSpace
  soft.anisotropy = 4
  dough.material.uniforms.soft.value = soft
  dough.material.uniforms.softened.value = 1
  dirty = true
})
const { loaf, shape } = dough
scene.add(loaf)
function shadow(w: number, d: number, x: number, z: number, opacity: number, core = 0.43) {
  const plane = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // Full strength out to `core` of the radius, then fading to the
      // edge; a `power` above 1 makes it drop off fast and trail away.
      // `tint` is the shadow's colour: a warm brown on the pale table, and
      // something darker for a dark surface, where that would not show.
      uniforms: {
        strength: { value: opacity },
        core: { value: core },
        power: { value: 1 },
        tint: { value: new T.Vector3(0.234, 0.092, 0.025) },
      },
      fragmentShader: `uniform float strength,core,power;uniform vec3 tint;varying vec2 p; void main(){gl_FragColor=vec4(tint,strength*pow(1.-smoothstep(core,1.,length(p)),power));}`,
    }),
  )
  plane.rotation.x = -Math.PI / 2
  plane.position.set(x, 0, z)
  scene.add(plane)
  return plane
}
const shadows = [
  shadow(5.3, 4.6, 0.49, 0.28, 0.4),
  shadow(4.1, 3.8, 0.12, 0.09, 0.49),
  shadow(3.85, 3.61, 0, 0.02, 0.95),
]
// The finished bake is served on a plate; its own soft shadow lies on the
// plate's well rather than the table.
const dish = plate(scene, () => (dirty = true))
// The bake's shadows on the plate, each a disc of radius 1 sized to the
// bake at the Finish step: a thin dark line where it touches, shade under
// its overhang, and a soft, light shadow falling toward the front and
// right, away from the window, like the kitchen's own.
const touch = shadow(2, 2, 0, 0, 0.45, 0.92)
const onDish = shadow(2, 2, 0, 0, 0.14, 0.5)
const cast = shadow(2, 2, 0, 0, 0.3, 0.74)
// The plate's own shadows on the table, drawn under it. They match the
// bake's: the same darkness, softness and direction, only shorter, since
// the plate is low.
const underDish = shadow(2, 2, 0, 0, 0.45, 0.93)
const dishCast = shadow(2, 2, 0, 0, 0.3, 0.8)
for (const s of [underDish, dishCast]) s.renderOrder = -2
const served = [touch, onDish, cast, underDish, dishCast]
for (const s of served) s.visible = false
const boardCamera = new T.PerspectiveCamera(25, 1, .25, 100)
let stretchingView = false
let framing: { half: number; back: number; front: number } | undefined
function resize() {
  dirty = true
  const w = innerWidth,
    h = innerHeight
  const usual = Math.min(w * (w <= 680 ? 0.18 : w <= 830 ? 0.14 : 0.109), h * 0.177)
  const s = stretchingView ? Math.min(usual, h * 0.132, w * 0.153) : usual
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8))
  renderer.setSize(w, h, false)
  camera.left = -w / s / 2
  camera.right = -camera.left
  camera.top = (h / s) * (stretchingView ? 0.608 : 0.574)
  camera.bottom = camera.top - h / s
  camera.position.set(0, 5.15, 8.57)
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()
  // Keep picking, bread and the slab on one camera. The serving plate
  // gets a closer, higher view to reveal the cut faces and toppings.
  const { distance, origin, scale } = framing
    ? boardFrame(w, h, framing.half, framing.back, framing.front)
    : plateFrame(w, h)
  boardCamera.position.set(0, framing ? boardSlope : .72, 1).setLength(distance)
  boardCamera.far = distance + 40
  boardCamera.lookAt(0, 0, 0)
  boardCamera.aspect = w / h
  boardCamera.fov = T.MathUtils.radToDeg(2 * Math.atan(h / (2 * scale * distance)))
  boardCamera.setViewOffset(w, h, 0, h * (0.5 - origin), w, h)
  boardCamera.updateMatrixWorld()
}
resize()
window.addEventListener('resize', () => {
  resize()
  roll?.resize(innerWidth, innerHeight)
})
// Bread can bake in a Dutch oven: first under its lid, then, once the lid
// is lifted, in the open until it browns. `inPot` shades the pot's floor
// round the dough. The pot is put away for now (`usePot`): everything
// bakes straight on the tray.
const usePot = false
const dutch = pot(scene, camera, () => (dirty = true))
const inPot = shadow(2, 2, 0, 0, 1, 0.6)
inPot.visible = false
let potted = false,
  // How far the lid is off, 0 to 1; whether it has been let go of above
  // the pot, and when; and a drag that is lifting it.
  lidOff = 0,
  lifted = false,
  liftedAt = 0,
  lifting: { id: number; from: number } | undefined
function setLid(k: number) {
  lidOff = Math.min(1, Math.max(0, k))
  dutch.place(potR, lidOff)
  // Under the lid the dough isn't seen.
  loaf.visible = !potted || lidOff > 0
  inPot.visible = potted && lidOff > 0
  dirty = true
}
let potR = 2,
  potFit = 1,
  potHigh = 1
// Close-up cards show the dough from the front, near the table's height:
// when the lid comes off, when the bake is served, and as the Finish
// step's front view. They draw layer 1: the dough and its shadows on
// the plate.
loaf.layers.enable(1)
for (const s of [touch, onDish, cast]) s.layers.enable(1)
const card = closeUp(
  scene,
  1,
  (by) => {
    if (halved) return
    loaf.rotation.y += by
    dirty = true
  },
  (picture) => download(picture, '-front'),
)
// A full turn the card gives the bake when it is served, in radians left.
let spin = 0
// Radius of the served bake where it stands on the plate.
let footR = 1,
  wideR = 1
// Rise and bake wait while a window or card is open over them.
function pause(is: boolean) {
  if (is === waiting) return
  waiting = is
  if (is) openedAt = performance.now()
  else {
    started += performance.now() - openedAt
    liftedAt += performance.now() - openedAt
  }
}
function download(picture: HTMLCanvasElement, suffix = '') {
  const a = document.createElement('a')
  a.download =
    'dough-days-' + recipeName(recipe).toLowerCase().replace(/ /g, '-') + suffix + '.png'
  a.href = picture.toDataURL()
  a.click()
}
function frontView(stay: boolean, done?: () => void) {
  if (plated)
    return card.show('plate', new T.Vector3(0, well, 0), plateRadius, 'Front view', { stay })
  if (halved)
    return card.show('board', new T.Vector3(0, well, plank.position.z), plank.scale.x, 'Front view', { stay })
  card.show(
    'plate',
    new T.Vector3(0, well, 0),
    dish.scale.x,
    stay ? 'Front view · drag to turn' : 'Fresh from the oven',
    {
      stay,
      done,
      ms: 5200,
      steam: !stay,
      foot: footR,
      wide: wideR,
      // From the front the bake's lowest band, next to the plate, is in
      // its own shade.
      light(on) {
        const u = dough.material.uniforms
        u.sunk.value = on ? Math.max(0, u.under.value) + 0.3 : 0
        u.shade.value = on ? 0.45 : 1
      },
    },
  )
}
function liftLid() {
  if (!potted || lifted || progress < 0.5) return
  lifted = true
  liftedAt = performance.now()
  lifting = undefined
  fx.steam(0.5, 0.574 - (potR * 0.4 * scale()) / innerHeight, (potR * scale()) / innerWidth)
  toast('Risen and pale. Now it browns in the open oven.')
  view()
  // Once the lid is on its way up, a look from the front at the dough
  // standing in the pot; the bake waits meanwhile.
  setTimeout(() => {
    if (!potted || !lifted || progress >= 1) return
    pause(true)
    const up = Math.min(potDeep * potR, 0.62 * potHigh * loaf.scale.x)
    // In that photo the oven is dark: the dough is dimmer and warmer
    // there, and darkest where it goes down into the pot.
    const u = dough.material.uniforms,
      sunk = u.sunk.value,
      deep = (1.7 * up) / loaf.scale.x
    card.show('pot', new T.Vector3(0, loaf.position.y + up, 0), potR, 'Lid off: risen, still pale', {
      steam: true,
      ms: 3600,
      done: () => pause(false),
      light(on) {
        u.glow.value.set(on ? 0.8 : 1, on ? 0.69 : 1, on ? 0.58 : 1)
        u.sunk.value = on ? deep : sunk
      },
    })
  }, 550)
}
// Screen pixels per unit of the scene.
const scale = () => Math.min(innerWidth * 0.109, innerHeight * 0.177)
const breathe = secondDough(scene, camera)

const clay = sculpt(dough, camera)
// The full bake (stretch, fill, fold, shape and proof a loaf) is what the
// game plays; Quick bake is the short one, picked at the Knead step and
// remembered. ?quick or ?full in the address starts in that one.
const asked = new URLSearchParams(location.search)
const remembered = () => {
  try {
    return localStorage.getItem('dough-days-bake')
  } catch {
    return null
  }
}
let full = asked.has('full') || (!asked.has('quick') && remembered() !== 'quick')
const g2 = asked.has('g2')
// Stretch: the dough pressed flat and pulled out into a sheet.
const sheet = stretching(dough, clay, camera, scene, renderer, shadows, report)
let sheetDone = false
// Fill: sprinkles and one paste put on the sheet. Which of the two is in
// hand, and the kinds picked for them.
const fill = filling(dough, scene, camera, () => sheet.look())
// Fold & roll: the filled sheet folded in three, pressed and rolled up.
const folder = folding(dough, clay, camera, folded)
// Shape: the risen dough drawn tight into a round or an oval loaf. Proof:
// that loaf in its basket.
const shaper = shaping(dough, clay, camera, shaped)
const cane = basket(scene, camera, () => (dirty = true))
// The shade between the dough and the basket's wall.
const inBasket = shadow(2, 2, 0, 0, 0.8, 0.8)
inBasket.visible = false
let scoop: 'sprinkle' | 'spread' = 'spread',
  sprinkle: Sprinkle = 'petals',
  spread: Spread = 'jam'
let muffin = false,
  steps = flow(!full),
  at = 0,
  stage: Step = steps[0],
  recipe = newRecipe()
// Dust & score: which of its three tools is in hand, and the powder and
// glaze picked for them.
type Mode = 'dust' | 'glaze' | 'cut'
let mode: Mode = 'dust',
  powder: Powder = 'flour',
  glaze: Glaze = 'butter'
type P3 = [number, number, number]
// What has been put on this dough. Cuts are in the dough's own space.
type Finish = { powders: Powder[]; glaze: Glaze | null; cuts: P3[][] }
let finish: Finish = { powders: [], glaze: null, cuts: [] }
// Cuts being drawn right now, by pointer or hand id.
const drawing = new Map<number, P3[]>()
/** Sends the cuts, finished and in progress, and the glaze to the dough. */
function showFinish() {
  // The crown: the middle of the dough as it lies, whatever its shape.
  const xyz = clay.rest,
    crown = [0, 0]
  for (let i = 0; i < xyz.length; i += 3) {
    crown[0] += (xyz[i] * 3) / xyz.length
    crown[1] += (xyz[i + 2] * 3) / xyz.length
  }
  const u = dough.material.uniforms
  const all = [...finish.cuts, ...[...drawing.values()].map((p) => resample(p))].slice(0, maxCuts)
  for (let c = 0; c < maxCuts; c++) {
    // Its length, so the shader can measure along it; 0 for no cut.
    u.cutOn.value[c] = c < all.length ? Math.max(0.01, pathLength(all[c])) : 0
    // A cut near the crown of the loaf, where the dough rises most, bursts
    // widest; one out toward the edge opens only a little.
    if (all[c]) {
      const mid = all[c][cutPoints >> 1]
      u.cutBig.value[c] = 0.42 + 0.95 * Math.exp(-((mid[0] - crown[0]) ** 2 + (mid[2] - crown[1]) ** 2) / 0.7)
    }
    all[c]?.forEach((p, i) =>
      u.cuts.value[c * cutPoints + i].set(p[0], p[1], p[2], i / (cutPoints - 1)),
    )
  }
  const g = glazes[finish.glaze ?? glaze]
  u.glazeTint.value.fromArray(g.tint)
  u.glazeDeepen.value = g.deepen
  u.glazeGloss.value = g.gloss
  dirty = true
}
// A cut bake (slice.ts). Every piece is one more drawing of the same
// dough, kept between two of the knife's planes and showing the crumb on
// its cut faces; they are laid on a board, which takes the plate's place.
const parts = [loaf]
for (let i = 0; i < mostCuts; i++) {
  const more = new T.Mesh(dough.geo, dough.material)
  more.visible = false
  more.layers.enable(1)
  scene.add(more)
  parts.push(more)
}
const plank = board(scene, () => (dirty = true))
const lighting = boardLight(scene)
const dressed = new Set<number>()
const plateRadius = 2.66
const platter = stoneware(plateRadius)
scene.add(platter)
// A cut face: its outline, where its plane is, and its highest point.
type Face = Section & {
  filling: T.CanvasTexture | null
  front: ReturnType<typeof cutSurface>
  back: ReturnType<typeof cutSurface>
}
// A piece lies between two cut faces (an end piece has one), may have
// something spread on either, and moves from one pose to another.
type Piece = { remaining?: Remainder; points: T.Vector3[]; lo: Face | null; hi: Face | null; sheets: [Daub | null, Daub | null]; from: T.Vector3; to: T.Vector3 }
let halved: Cut | undefined,
  // The cuts in order across the bake, and the pieces between them.
  batch: ReturnType<typeof fermentation> | undefined,
  bakedFilling: ReturnType<typeof interior> = [],
  cuts: Face[] = [],
  pieces: Piece[] = [],
  // How far the bake reaches across the cuts, how it was turned and where it stood when first cut.
  span: [number, number] = [0, 0],
  along: [number, number] = [0, 0],
  crownY = 0,
  wholeSize = 1,
  tray: ReturnType<typeof serving> | undefined,
  plated = false,
  active = -1,
  returning = -1,
  cutFrom = 0,
  // The pieces are laid out on the board, rather than still standing
  // as the loaf they were; they are on their way since `movedAt`.
  laid = false,
  movedAt = 0,
  moveFor = 1,
  settled = true,
  // Five cuts made: lay the pieces out as soon as they have parted.
  fifth = false,
  // The knife is in hand at the Finish step, and the drag it is making.
  knife = false,
  stroke: { id: number; from: [number, number]; to: [number, number] } | undefined
const home = new T.Vector3()
const upright = new T.Vector3(0, 1, 0)
const unturn = new T.Quaternion()
const low = () => Math.max(dough.material.uniforms.under.value, 0)
parts.forEach((mesh, i) => {
  // The one material draws every piece: say which just before each.
  mesh.onBeforeRender = (_r, _s, cam) => {
    const u = dough.material.uniforms,
      piece = halved && pieces[i]
    u.bite.value = bites.get(i)?.edge ?? noBite
    u.onPlate.value = plated
    u.keep.value = piece ? 1 : 0
    if (halved && piece) {
      unturn.copy(mesh.quaternion).invert()
      u.eye.value.set(0, 0, -1).transformDirection(cam.matrixWorld).applyQuaternion(unturn)
      u.bounds.value.set(piece.lo?.d ?? -1000, piece.hi?.d ?? 1000)
      u.biteBounds.value.set(piece.lo?.d ?? span[0], piece.hi?.d ?? span[1])
      u.foot.value.set(0, -1, 0).applyQuaternion(mesh.quaternion)
      u.localEye.value.copy(cam.position).applyMatrix4(mesh.matrixWorld.clone().invert())
    }
    dough.material.uniformsNeedUpdate = true
  }
})
// What is in hand to spread on a cut face, photos of the real spreads to
// paint with, and the drags spreading right now.
let topping: Topping | Fruit = 'jam'
const photos = Object.fromEntries(
  [...Object.keys(toppings), ...Object.keys(fruits)].map((k) => {
    const photo = new Image()
    photo.src = garnishPhoto(k as Topping | Fruit)
    return [k, photo]
  }),
) as Record<Topping | Fruit, HTMLImageElement>
const spreading = new Map<number, { on: Daub; u: number; v: number }>()
/** The cut face under a point of the screen, and where on it. */
function onFace(x: number, y: number, i = active, intact = false) {
  if (!halved || !settled || !laid) return
  const ray = boardRay(x,y).ray
  const from = ray.origin, way = ray.direction, [nx,nz] = halved.n
  const piece = pieces[i]
  if (!piece) return
  const mesh = parts[i]
  mesh.updateMatrixWorld()
  const o = mesh.worldToLocal(from),
    dir = way.applyQuaternion(unturn.copy(mesh.quaternion).invert()),
    turned = nx * dir.x + nz * dir.z,
    k: 0 | 1 = turned < 0 ? 1 : 0,
    face = k ? piece.hi : piece.lo
  if (!face || Math.abs(turned) < 1e-4) return
  const tau = (face.d - nx * o.x - nz * o.z) / turned
  o.addScaledVector(dir, tau)
  const xOnCut = -nz*o.x + nx*o.z
  if (!inside(face, xOnCut, o.y)) return
  if (!intact && !remains(bites.get(i)?.edge ?? noBite,xOnCut,o.y)) return
  return { piece, k, face, distance: tau * mesh.scale.x,
    u: (xOnCut - face.from) / face.width, v: (o.y - low()) / (face.high - low()) }
}
function markDressed() {
  if (dressed.has(active)) return
  dressed.add(active)
  if (platedSlices.length && !platedSlices.includes(active)) platedSlices.push(active)
  view()
}

function spreadAt(id: number, x: number, y: number, at = onFace(x, y)) {
  const from = spreading.get(id)
  if (!at) return spreading.delete(id)
  const on = (at.piece.sheets[at.k] ??= daub(at.face.width, at.face.high - low()))
  const surface = at.k ? at.face.front : at.face.back
  surface.coat(on)
  const size = parts[active].scale.x
  if (topping in fruits) {
    // Fruit goes on a piece at a time: one where the pointer comes down,
    // and along a drag another whenever there is room for it.
    const fruit = fruits[topping as Fruit]
    if (from?.on === on && Math.hypot((at.u - from.u) * on.wide, (at.v - from.v) * on.high) < fruit.size * 0.9)
      return
    const cell = Math.floor(Math.random() * fruit.pieces)
    if (surface.fruit.add(on, topping as Fruit, at.u, at.v, photos[topping], cell, (Math.random() - 0.5) * 2.4)) {
      spreading.set(id, { on, u: at.u, v: at.v })
      markDressed()
    } else if (!from) spreading.set(id, { on, u: -9, v: -9 })
    dirty = true
    return
  }
  const paste = topping as Topping
  // Fill in between this point and the last, so a quick drag leaves no gaps.
  const steps =
    from?.on === on
      ? Math.ceil(Math.hypot((at.u - from.u) * on.wide, (at.v - from.v) * on.high) / (0.05 / size))
      : 1
  for (let i = 1; i <= steps; i++) {
    const k = i / steps
    on.paint(
      from && steps > 1 ? from.u + (at.u - from.u) * k : at.u,
      from && steps > 1 ? from.v + (at.v - from.v) * k : at.v,
      0.21 / size,
      photos[paste],
      toppings[paste].colour,
      toppings[paste].gloss,
      i === 1 && from?.on !== on,
    )
  }
  markDressed()
  surface.fruit.settle(on)
  spreading.set(id, { on, u: at.u, v: at.v })
  dirty = true
}
const line = document.createElement('div')
line.id = 'knife'
line.hidden = true
el('studio').append(line)
/** Sets the pieces on their way to where they are to go. */
function move(ms: number) {
  movedAt = performance.now()
  moveFor = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : ms
  settled = false
  dirty = true
}
/**
 * The pieces between the cuts, standing where the loaf stood with a gap
 * at every cut. `fresh` is the cut just made, in order across the bake.
 */
function part(fresh: number) {
  if (!halved) return
  const normal = halved.n
  const n = cuts.length,
    size = loaf.scale.x,
    gap = cutGap * size,
    q = new T.Quaternion().setFromAxisAngle(upright, cutFrom),
    across = new T.Vector3(halved.n[0], 0, halved.n[1]).applyQuaternion(q)
  pieces = Array.from({ length: n + 1 }, (_, k) => {
    if (k) parts[k].add(cuts[k-1].back.mesh)
    if (k < n) parts[k].add(cuts[k].front.mesh)
    parts[k].visible = true
    parts[k].scale.copy(loaf.scale)
    parts[k].quaternion.copy(q)
    // A new piece starts where the piece it was cut from stood.
    const was = (k <= fresh ? k : k - 1) - (n - 1) / 2
    return {
      points: samples(clay.rest, dough.geo.index!.array, normal,
        cuts[k - 1]?.d ?? span[0], cuts[k]?.d ?? span[1], low()),
      lo: k ? cuts[k - 1] : null,
      hi: k < n ? cuts[k] : null,
      sheets: [null, null],
      from: home.clone().addScaledVector(across, was * gap),
      to: home.clone().addScaledVector(across, (k - n / 2) * gap),
    }
  })
  move(260)
}
/** Keep the loaf at the back and bring one cut face up to the player. */
function layOut() {
  if (!halved || laid || !settled) return
  laid = true
  fifth = knife = false
  el('toast').hidden = true
  const edges = [span[0], ...cuts.map(c => c.d), span[1]]
  tray = serving(halved.n, edges, along, low(), crownY, cutFrom, wholeSize)
  // Prefer a middle slice, or the smaller half for a single cut.
  active = cuts.length === 1
    ? Number(tray.slots[1].half < tray.slots[0].half)
    : Math.floor(cuts.length / 2)
  returning = -1
  move(1050)
  view()
}

function selectSlice(i: number) {
  if (!tray || !halved || !settled || plated || !pieces[i] || active === i) return
  spreading.clear()
  returning = active
  active = i
  move(920)
  view()
}

// The geometry still contains the whole loaf. Match shader clipping and
// compare depths of the visible crusts and the cut faces between them.
function pickSlice(x: number, y: number, intact = false) {
  if (!tray || !halved) return { picked: -1, nearest: Infinity }
  const ray = boardRay(x,y)
  const [nx, nz] = halved.n
  let nearest = Infinity, picked = -1
  for (const [i, piece] of pieces.entries()) {
    const mesh = parts[i]
    if (!mesh.visible) continue
    const at = onFace(x, y, i, intact)
    if (at) {
      const distance = at.distance
      if (distance < nearest) {
        nearest = distance
        picked = i
      }
    }
    if (plated) {
      // The flat underside facing the player is made in the crust shader.
      // Cast onto that plane too, since the uncut mesh curves below it.
      const local = ray.ray.clone().applyMatrix4(mesh.matrixWorld.clone().invert())
      const p = local.intersectPlane(new T.Plane(upright,-low()-.012),new T.Vector3())
      if (p) {
        const u = nx*p.z-nz*p.x, d = nx*p.x+nz*p.z
        const left = piece.lo?.d ?? span[0], right = piece.hi?.d ?? span[1]
        const edge = bites.get(i)?.edge ?? noBite
        if (d >= left && d <= right && (intact || remains(edge,u,p.y,-crustOffset(edge,(d-left)/(right-left)))) &&
            [piece.lo,piece.hi].some(face => face && inside(face,u,bottomAt(u,low())+.002))) {
          const distance = ray.ray.origin.distanceTo(mesh.localToWorld(p))
          if (distance < nearest) { picked = i; nearest = distance }
        }
      }
      const wall = walls.get(i)
      const fruit = [piece.lo?.back,piece.hi?.front].flatMap(f => f?.mesh.children ?? [])
      const targets = fruit.filter(child => child.visible)
      if (wall) targets.push(wall)
      const hit = ray.intersectObjects(targets,false)[0]
      if (hit && hit.distance < nearest) { picked = i; nearest = hit.distance }
    }
    for (const hit of ray.intersectObject(mesh, false)) {
      if (hit.distance >= nearest) break
      const p = mesh.worldToLocal(hit.point)
      if (!intact && !remains(bites.get(i)?.edge ?? noBite,nx*p.z-nz*p.x,p.y)) continue
      const d = nx * p.x + nz * p.z
      if (p.y >= low() && d >= (piece.lo?.d ?? -Infinity) && d <= (piece.hi?.d ?? Infinity)) {
        nearest = hit.distance
        picked = i
        break
      }
    }
  }
  return { picked, nearest }
}

function serveFrame(t: number) {
  if (!tray) return
  const align = returning < 0 ? Math.min(1, t / 0.4) : 1
  // Once dressed, a slice always travels flat between the board and
  // the plate. Bare slices can still return to their upright slots.
  for (const i of tray.slots.keys()) {
    const out =
      i === returning
        ? Math.max(0, 1 - 2 * t)
        : i !== active
          ? 0
          : Math.max(0, returning < 0 ? (t - 0.4) / 0.6 : 2 * t - 1)
    const flat = dressed.has(i)
    parts[i].visible = !flat || out > 0
    if (!parts[i].visible) continue
    const next = tray.pose(i, align, flat ? 1 : out)
    if (flat && out < 1) {
      const travel = 1 - T.MathUtils.smoothstep(out, 0, 1)
      next.p.x += (camera.right * 1.3 + plank.scale.x) * travel
      next.p.y += 0.32 * Math.sin(travel * Math.PI)
    }
    placeSlice(i, next)
  }
}

function placeSlice(i: number, pose: { p: T.Vector3; q: T.Quaternion; size: number }) {
  const mesh = parts[i]
  mesh.position.copy(pose.p)
  mesh.position.y += well
  mesh.quaternion.copy(pose.q)
  mesh.scale.setScalar(pose.size)
}

function frameBoard() {
  const depth = plank.scale.z
  framing =
    halved && !plated
      ? { half: plank.scale.x, back: plank.position.z - depth, front: plank.position.z + depth }
      : undefined
  resize()
}

let servingPlate: ReturnType<typeof arrangement> | undefined
let selected = -1
let layoutStyle: Layout = 'staggered'
let platedSlices: number[] = []
let dragging: { id: number; start: T.Vector3; at: Placement; rotate: boolean } | undefined

// Include raised toppings when a second slice rests on this one.
function fruitSupports(i: number) {
  const piece = pieces[i]
  const surface = tray!.slots[i].side > 0 ? piece.hi?.front : piece.lo?.back
  if (!surface) return []
  return surface.mesh.children.filter(fruit=>fruit.visible).map((fruit) => {
    fruit.updateMatrix()
    const geometry = (fruit as T.Mesh).geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    return new T.Vector3(0, 0, geometry.boundingBox!.max.z)
      .applyMatrix4(fruit.matrix)
      .applyMatrix4(surface.mesh.matrix)
  })
}

const garnish = garnishLayer(scene, plateRadius, photos, lighting.map)
let accent: Accent = 'mint'
let plateMode: 'Arrange' | 'Garnish' | 'Eat' = 'Arrange'
const bites = new Map<number,Bite>()
const biteHistory: Array<() => void> = []
const walls = new Map<number,T.Mesh>()
const torn = tornMaterial(dough.material.uniforms.soft,dough.material.uniforms.crumb)


function extent(i: number) {
  const piece = pieces[i]
  const face = tray!.slots[i].side > 0 ? piece.hi! : piece.lo!
  return {left:face.from, right:face.from+face.width, low:low(), high:crownY, border:face.border}
}

function applyBite(i:number, bite?:Bite) {
  const wall = walls.get(i)
  wall?.removeFromParent()
  wall?.geometry.dispose()
  walls.delete(i)
  const piece = pieces[i]
  const [nx,nz] = halved!.n
  if (bite) bites.set(i,bite)
  else bites.delete(i)
  const edge = bite?.edge ?? noBite
  const thickness = (piece.hi?.d ?? span[1]) - (piece.lo?.d ?? span[0])
  const visible = (u:number, y:number, r=0) => remains(edge,u,y,r*.78)
  for (const s of [0,1] as const) {
    const surface = s ? piece.hi?.front : piece.lo?.back
    if (!surface) continue
    surface.mesh.material.uniforms.bite.value = edge
    surface.mesh.material.uniforms.pinch.value = bite ? bitePressure(thickness) : 0
    const sheet = piece.sheets[s]
    if (sheet) surface.fruit.reveal(sheet,visible)
  }
  if (!bite) piece.remaining = undefined
  else if (bite.gone) piece.remaining = { points: [], n: [nx,nz], edge }
  else {
    const {geometry,samples} = tornEdge(clay.rest,dough.geo.index!.array,[nx,nz],
      piece.lo?.d ?? span[0],piece.hi?.d ?? span[1],extent(i),edge)
    const mesh = new T.Mesh(geometry,torn)
    mesh.layers.enable(1)
    parts[i].add(mesh)
    walls.set(i,mesh)
    const points = piece.points.filter(v => visible(nx*v.z - nz*v.x, v.y)).concat(samples)
    piece.remaining = { points, n: [nx,nz], edge }
  }
  servingPlate!.refresh(i,piece.remaining?.points ?? piece.points)
}

function takeBite(e:PointerEvent, i:number) {
  if (i<0 || !halved) return
  const [nx,nz] = halved.n
  const at = onFace(e.clientX,e.clientY,i)
  const point = platePoint(e)
  if (!point) return
  const local = parts[i].worldToLocal(point)
  const u = at ? at.face.from + at.u * at.face.width : nx*local.z-nz*local.x
  const y = at ? low()+at.v*(at.face.high-low()) : local.y
  const before = bites.get(i)
  biteHistory.push(() => applyBite(i,before))
  const bite = nextBite(extent(i),u,y,before)
  // Crumbs leave the new edge, even if a finger stays on one spot.
  const face = tray!.slots[i].side > 0 ? pieces[i].hi! : pieces[i].lo!
  const edge = bite.edge
  const x = biteEdge(edge,edge[3])
  const origin = new T.Vector3(nx*face.d-nz*x,edge[3],nz*face.d+nx*x)
  parts[i].localToWorld(origin).project(boardCamera)
  applyBite(i,bite)
  displayPlate()
  fx.crunch(.5+.5*origin.x,.5-.5*origin.y)
  view()
}

function restoreBread() {
  for (const i of bites.keys()) applyBite(i)
  garnish.show(true)
  biteHistory.length = 0
}

function endPlateTool() {
  if (plateMode === 'Eat') {
    restoreBread()
    displayPlate()
  }
  plateMode = 'Arrange'
  view()
}

function updatePlateTools() {
  const editing = plated && plateMode !== 'Arrange'
  el('plateTools').hidden = !plated || editing
  button('garnish').disabled = button('eat').disabled = !settled
  el('finishTools').hidden = !editing
  el('pickAccent').hidden = plateMode !== 'Garnish'
  el('pickAccent').querySelector('span')!.textContent = accents[accent]
  el('biteHint').hidden = plateMode !== 'Eat'
  el('biteHint').textContent = servingPlate?.shadows.size || garnish.left ? 'Tap to eat' : 'All gone!'
  button('finishUndo').disabled = !(plateMode === 'Eat' ? biteHistory.length : garnish.count)
  button('finishUndo').title = plateMode === 'Eat' ? 'Undo bite' : 'Remove last garnish'
  button('finishUndo').setAttribute('aria-label',button('finishUndo').title)
  button('finishDone').textContent = plateMode === 'Eat' ? 'Back to plate' : 'Done'
  canvas.classList.toggle('tasting',editing)
  document.body.dataset.plateTool = plateMode
}

function displayPlate() {
  if (!servingPlate) return
  const layout = servingPlate.layout(garnish.supports())
  const above: [number, number][][] = []
  for (const [i, outline] of [...servingPlate.shadows].reverse()) {
    const piece = pieces[i]
    const face = tray!.slots[i].side > 0 ? piece.hi?.front : piece.lo?.back
    face?.cover(above, 2 * plateRadius)
    above.push(outline)
  }
  pieces.forEach((_, i) => {
    const pose = layout.get(i)
    parts[i].visible = !!pose
    if (pose) placeSlice(i, pose)
  })
  lighting.update(2 * plateRadius, 2 * plateRadius, 0, pieces, parts, true)
  dirty = true
}

function choosePlated(i: number) {
  if (!servingPlate?.settings.has(i)) return
  selected = i
  view()
}

function rotatePlated(step: number) {
  const at = servingPlate?.settings.get(selected)
  if (!at || !plated) return
  servingPlate!.move(selected, { ...at, turn: at.turn + (step * Math.PI) / 18 })
  displayPlate()
  keep()
}

const tablePlane = new T.Plane(upright, -well)
function platePoint(e: PointerEvent) {
  return boardRay(e.clientX, e.clientY).ray.intersectPlane(tablePlane, new T.Vector3())
}

function grabPlated(e: PointerEvent) {
  if (!settled || dragging || !servingPlate) return
  // Match the depth buffer even where a berry overlaps the front crust.
  const { picked: i, nearest } = pickSlice(e.clientX, e.clientY)
  const item = garnish.pick(boardRay(e.clientX,e.clientY), nearest)
  if (plateMode === 'Eat') {
    if (item >= 0) {
      biteHistory.push(garnish.eat(item))
      displayPlate()
      fx.crunch(e.clientX / innerWidth, e.clientY / innerHeight, false)
      view()
      return
    }
    // Repeated taps on a bite mark keep eating, but visible food wins.
    return takeBite(e, i >= 0 ? i : pickSlice(e.clientX,e.clientY,true).picked)
  }
  const start = platePoint(e)
  if (plateMode === 'Garnish') {
    if (item >= 0) garnish.remove(item)
    else if (!start || i !== -1 || !garnish.toggle(accent,start.x,start.z,servingPlate.shadows))
      return toast('Tap an open spot inside the rim.')
    displayPlate()
    view()
    keep()
    return
  }
  if (item >= 0) return
  const at = servingPlate.settings.get(i)
  if (!at || !start) return
  choosePlated(i)
  dragging = { id: e.pointerId, start, at, rotate: e.shiftKey || e.button === 2 }
  canvas.setPointerCapture(e.pointerId)
}

function dragPlated(e: PointerEvent) {
  if (!dragging || dragging.id !== e.pointerId || !servingPlate) return
  const p = platePoint(e)
  if (!p) return
  const { start, at, rotate } = dragging
  const next = { ...at }
  if (rotate) {
    next.turn += Math.atan2(start.z - at.z, start.x - at.x) - Math.atan2(p.z - at.z, p.x - at.x)
  } else {
    next.x += p.x - start.x
    next.z += p.z - start.z
  }
  servingPlate.move(selected, next)
  displayPlate()
}

// A dressed slice joins the next plate automatically. Once the user
// chooses a subset, keep that selection across trips back to the board.
function plateSelection() {
  if (platedSlices.length) return platedSlices
  return dressed.size ? [...dressed] : [...pieces.keys()]
}

function setPlate(indices: number[]) {
  const previous = servingPlate?.settings
  servingPlate = arrangement(
    tray!.plate(indices, plateRadius), tray!.slots, pieces, plateRadius, fruitSupports,
  )
  if (previous && previous.size === indices.length && indices.every((i) => previous.has(i))) {
    for (const [i, at] of previous) servingPlate.move(i, at)
  } else {
    stylePlate(servingPlate, layoutStyle, plateRadius)
  }
  selected = indices.includes(active) ? active : indices[0]
  displayPlate()
}

function includeSlice(i: number) {
  if (!plated || !settled || !servingPlate) return
  const ids = [...servingPlate.settings.keys()]
  if (ids.length === 1 && ids[0] === i) return
  platedSlices = ids.includes(i) ? ids.filter(k => k !== i) : [...ids, i]
  setPlate(platedSlices)
  if (platedSlices.includes(i)) selected = i
  view()
  keep()
}

function clearSlice() {
  if (!tray || plated || !laid || !settled || !dressed.has(active)) return
  const piece = pieces[active]
  const side = tray.slots[active].side > 0 ? 1 : 0
  const surface = side ? piece.hi!.front : piece.lo!.back
  spreading.clear()
  surface.coat(null)
  surface.fruit.clear()
  piece.sheets[side]?.dispose()
  piece.sheets[side] = null
  dressed.delete(active)
  view()
  keep()
}

function togglePlate() {
  if (!tray || !laid || !settled) return
  spreading.clear()
  platter.visible = plated = !plated
  plank.visible = !plated
  frameBoard()
  if (plated) {
    garnish.show(true)
    setPlate(plateSelection())
  } else {
    garnish.show(false)
    active = selected
    returning = -1
    for (const cut of cuts) {
      cut.front.cover([], 0)
      cut.back.cover([], 0)
    }
  }
  dragging = undefined
  // Refresh the face occlusion and contact shadows before taking a photo.
  move(1)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 210, easing: 'ease-out' })
  }
  view()
}

/** One more cut through the served bake. */
function slice(cut: Cut) {
  const xyz = clay.rest,
    index = dough.geo.index!.array,
    u = dough.material.uniforms
  if (!halved) {
    const o = outline(xyz, index, cut),
      lo = cut.d - o.deep[1],
      hi = cut.d + o.deep[0],
      d = cutRoom([], cut.d, lo, hi)
    if (d === null || cut.d < lo - 0.25 || cut.d > hi + 0.25)
      return toast('Drag right across the bake to cut it.')
    crownY = 0
    let radius2 = 0, from = Infinity, to = -Infinity
    for (let i = 0; i < xyz.length; i += 3) {
      radius2 = Math.max(radius2, xyz[i] ** 2 + xyz[i + 2] ** 2)
      crownY = Math.max(crownY, xyz[i + 1])
      const t = -cut.n[1] * xyz[i] + cut.n[0] * xyz[i + 2]
      from = Math.min(from, t)
      to = Math.max(to, t)
    }
    halved = { n: cut.n, d }
    span = [lo, hi]
    along = [from, to]
    wholeSize = loaf.scale.x
    cutFrom = loaf.rotation.y
    home.copy(loaf.position)
    spin = 0
    u.slab.value.set(cut.n[0], 0, cut.n[1], 0)
    plank.visible = true
    dish.visible = false
    for (const s of served) s.visible = false
    const { half, back, front } = boardBounds(Math.sqrt(radius2), wholeSize)
    plank.scale.x = half
    plank.scale.z = (front - back) / 2
    plank.position.z = (back + front) / 2
    frameBoard()
    cut = halved
    toast('Cut again for slices, up to ' + mostCuts + ' cuts, or add toppings.')
  } else {
    const d = cutRoom(cuts.map((c) => c.d), cut.d, span[0], span[1])
    if (d === null) return toast('No room for another cut there.')
    cut = { n: halved.n, d }
  }
  const profile = section(xyz, index, cut, low())
  if (!profile) {
    if (!cuts.length) mend()
    return toast('Drag right across the bake to cut it.')
  }
  const grid = sectionGrid(profile)
  const source = full && snapshots.fill
  const filling = source
    ? fillingMap(bakedFilling, source.fill, cut, profile)
    : null
  const face: Face = {
    filling,
    ...profile,
    front: cutSurface(grid, profile, low(), cut.n, 1, dough, filling),
    back: cutSurface(grid, profile, low(), cut.n, -1, dough, filling),
  }
  plank.scatter(cut, face, wholeSize, cutFrom, cuts.length === 0)
  cuts.push(face)
  cuts.sort((p, q) => p.d - q.d)
  fifth = cuts.length === mostCuts
  part(cuts.indexOf(face))
  view()
}
/** Makes the bake whole again, back on its plate. */
function mend(show = true) {
  if (!halved) return
  restoreBread()
  garnish.clear()
  plateMode = 'Arrange'
  for (const piece of pieces) for (const s of piece.sheets) s?.dispose()
  for (const cut of cuts) {
    for (const side of [cut.front, cut.back]) {
      side.mesh.removeFromParent()
      side.fruit.dispose()
      side.mesh.material.uniforms.overhead.value?.dispose()
      side.mesh.material.dispose()
    }
    cut.filling?.dispose()
    cut.front.mesh.geometry.dispose()
  }
  pieces = []
  cuts = []
  spreading.clear()
  halved = undefined
  settled = true
  laid = fifth = false
  tray = undefined
  platter.visible = plated = false
  dressed.clear()
  dragging = servingPlate = undefined
  platedSlices = []
  layoutStyle = 'staggered'
  loaf.visible = true
  active = returning = -1
  loaf.scale.setScalar(wholeSize)
  plank.visible = false
  frameBoard()
  for (const more of parts.slice(1)) more.visible = false
  lighting.mesh.visible = false
  loaf.position.copy(home)
  loaf.rotation.set(0, cutFrom, 0)
  if (show) {
    dish.visible = true
    for (const s of served) s.visible = true
    view()
  }
}
function boardRay(x:number,y:number) {
  const ray = new T.Raycaster()
  ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),halved ? boardCamera : camera)
  return ray
}
/** Where a point of the screen is on the table, in the dough's space. */
function onTable(x: number, y: number): [number, number] {
  const { origin: p, direction: way } = boardRay(x,y).ray
  p.addScaledVector(way, (0.5 - p.y) / way.y)
  // A cut bake is measured as it stood whole, not by its parted pieces.
  if (halved)
    p.sub(home)
      .applyAxisAngle(upright, -cutFrom)
      .divideScalar(loaf.scale.x)
  else loaf.worldToLocal(p)
  return [p.x, p.z]
}
function showStroke() {
  line.hidden = !stroke
  if (!stroke) return
  const dx = stroke.to[0] - stroke.from[0],
    dy = stroke.to[1] - stroke.from[1]
  line.style.left = stroke.from[0] + 'px'
  line.style.top = stroke.from[1] + 'px'
  line.style.width = Math.hypot(dx, dy) + 'px'
  line.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)'
}
function endStroke() {
  if (!stroke) return
  const { from, to } = stroke
  stroke = undefined
  showStroke()
  if (!settled || cuts.length >= mostCuts || laid) return
  const cut = cutAlong(onTable(...from), onTable(...to), halved)
  if (cut) slice(cut)
  else
    toast(
      halved
        ? 'Cut alongside the first cut, right across the bake.'
        : 'Drag right across the bake to cut it.',
    )
}
function reset(m = false) {
  muffin = m
  recipe = { ...newRecipe(m ? 'muffin' : 'bread'), flavour: recipe.flavour, quick: !full }
  shape(m)
  finish = { powders: [], glaze: null, cuts: [] }
  drawing.clear()
  showFinish()
  clay.restore()
  loaf.rotation.y = 0
  for (const plane of shadows) plane.scale.setScalar(m ? 0.68 : 1)
}
// A touch screen has no Alt, Shift or right button: a switch in the header
// says what a drag does at Knead, and two fingers turn the dough.
let fingers = matchMedia('(pointer: coarse)').matches
let touchTool: 'press' | 'pull' | 'smooth' = 'press'
byTouch(fingers)
function pointerTool(e: PointerEvent): Tool {
  if (e.button === 2 || stage === 'photo') return 'rotate'
  if (stage === 'score') return mode === 'glaze' ? 'glaze' : 'dust'
  return e.altKey ? 'pull' : e.shiftKey ? 'smooth' : fingers ? touchTool : 'press'
}
// Fingers on the dough, and the two that are turning it.
const touching = new Map<number, [number, number]>()
let twist: { a: number; b: number; angle: number; x: number } | undefined
/** The last stroke a finger began, so that a second finger coming down
 *  right after it can take its mark back. */
let lastTouch = { id: -1, at: 0, marks: 0 }
const turnable = () => !plated && !halved && (stage === 'knead' || stage === 'score')
function twistStart(first: number, second: number) {
  // The first finger had already begun to press, dust or cut: that ends,
  // and what it left in the moment before the second came down is undone.
  const fresh = lastTouch.id === first && performance.now() - lastTouch.at < 450
  if (drawing.delete(first)) {
    history.pop()
    button('undo').disabled = !history.length
    showFinish()
  } else {
    clay.end(first)
    if (fresh && history.length > lastTouch.marks) undo()
  }
  const [ax, ay] = touching.get(first)!,
    [bx, by] = touching.get(second)!
  twist = { a: first, b: second, angle: Math.atan2(by - ay, bx - ax), x: (ax + bx) / 2 }
}
function twistMove() {
  if (!twist) return
  const [ax, ay] = touching.get(twist.a)!,
    [bx, by] = touching.get(twist.b)!
  const angle = Math.atan2(by - ay, bx - ax),
    x = (ax + bx) / 2
  // The shorter way round, so the turn doesn't jump where the angle wraps.
  const turned = Math.atan2(Math.sin(angle - twist.angle), Math.cos(angle - twist.angle))
  // Twisting turns the dough with the fingers; sliding both sideways turns
  // it as a right-drag does.
  loaf.rotation.y += (x - twist.x) * 0.011 - turned
  twist.angle = angle
  twist.x = x
  dirty = true
}
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onpointerdown = (e) => {
  if (e.pointerType === 'touch') {
    if (!fingers) {
      fingers = true
      byTouch(true)
      view()
    }
    touching.set(e.pointerId, [e.clientX, e.clientY])
    if (twist) return
    if (touching.size === 2 && turnable()) {
      canvas.setPointerCapture(e.pointerId)
      const [first] = touching.keys()
      return twistStart(first, e.pointerId)
    }
    lastTouch = { id: e.pointerId, at: performance.now(), marks: history.length }
  }
  if (potted && !lifted && progress >= 0.5) {
    canvas.setPointerCapture(e.pointerId)
    lifting = { id: e.pointerId, from: e.clientY + lidOff * 2.2 * scale() }
    return
  }
  if (timed(stage)) return
  // Choose a slice on the back row, or paint the flat slice in front.
  if (plated) return grabPlated(e)
  if (halved && laid) {
    if (settled && e.button !== 2) {
      const at = onFace(e.clientX, e.clientY)
      if (!at) return selectSlice(pickSlice(e.clientX, e.clientY).picked)
      canvas.setPointerCapture(e.pointerId)
      spreadAt(e.pointerId, e.clientX, e.clientY, at)
    }
    return
  }
  if (stroke || (halved && (e.button === 2 || !settled))) return
  canvas.setPointerCapture(e.pointerId)
  if (stage === 'photo' && (knife || halved) && e.button !== 2) {
    stroke = { id: e.pointerId, from: [e.clientX, e.clientY], to: [e.clientX, e.clientY] }
    return showStroke()
  }
  const x = e.clientX / innerWidth,
    y = e.clientY / innerHeight
  if (stage === 'stretch') {
    // A sheet stays square to the table, so it isn't turned.
    // With the rolling pin out a drag rolls it; Alt or Shift still work
    // the dough by hand.
    if (e.button === 2) return
    if (inHand === 'hands' && roll?.hitPin(x,y)) {
      setTool('pin')
      rollStart(e.pointerId,x,y)
      return
    }
    if (inHand === 'pin' && !e.shiftKey && !e.altKey) rollStart(e.pointerId, x, y)
    else stretchStart(e.pointerId, x, y, e.shiftKey ? 'mend' : e.altKey ? 'pull' : undefined)
    return
  }
  if (stage === 'fill') {
    if (e.button !== 2) fillStart(e.pointerId, x, y)
    return
  }
  if (stage === 'fold') {
    if (e.button !== 2) foldStart(e.pointerId, x, y)
    return
  }
  if (stage === 'shape') {
    if (e.button !== 2) shapeStart(e.pointerId, x, y)
    return
  }
  if (stage === 'score' && mode === 'cut' && e.button !== 2)
    return cutStart(e.pointerId, x, y)
  begin(e.pointerId, pointerTool(e), x, y)
}
canvas.onpointermove = (e) => {
  if (touching.has(e.pointerId)) touching.set(e.pointerId, [e.clientX, e.clientY])
  if (twist) {
    if (e.pointerId === twist.a || e.pointerId === twist.b) twistMove()
    return
  }
  if (plated) return dragPlated(e)
  if (lifting?.id === e.pointerId)
    setLid(Math.min(0.5, (lifting.from - e.clientY) / (2.2 * scale())))
  if (drawing.has(e.pointerId))
    cutMove(e.pointerId, e.clientX / innerWidth, e.clientY / innerHeight)
  if (stroke?.id === e.pointerId) {
    stroke.to = [e.clientX, e.clientY]
    showStroke()
  }
  if (spreading.has(e.pointerId)) spreadAt(e.pointerId, e.clientX, e.clientY)
  if (clay.strokes.has(e.pointerId)) {
    dirty = true
    clay.move(e.pointerId, e.clientX / innerWidth, e.clientY / innerHeight)
  }
  if (sheet.holds.has(e.pointerId)) {
    dirty = true
    sheet.move(e.pointerId, e.clientX / innerWidth, e.clientY / innerHeight)
  }
  roll?.move(e.pointerId, e.clientX / innerWidth, e.clientY / innerHeight)
  fill.move(e.pointerId, e.clientX / innerWidth, e.clientY / innerHeight)
  folder.move(e.pointerId, e.clientX / innerWidth, e.clientY / innerHeight)
  shaper.move(e.pointerId, e.clientX / innerWidth, e.clientY / innerHeight)
}
// A finger that lifts (or is taken over by the system) is no longer on the
// dough; the turn ends with either of its two fingers.
const liftFinger = (e: PointerEvent) => {
  touching.delete(e.pointerId)
  if (twist && (e.pointerId === twist.a || e.pointerId === twist.b)) twist = undefined
}
addEventListener('pointerup', liftFinger)
addEventListener('pointercancel', liftFinger)
canvas.onlostpointercapture = (e) => {
  liftFinger(e)
  if (dragging?.id === e.pointerId) {
    dragging = undefined
    keep()
    return
  }
  if (lifting?.id === e.pointerId) {
    // Raised far enough, the lid comes off; otherwise it settles back.
    lifting = undefined
    if (lidOff > 0.12) liftLid()
    else setLid(0)
  }
  sheet.end(e.pointerId)
  roll?.end(e.pointerId)
  if (stroke?.id === e.pointerId) endStroke()
  // A finished stroke of spread goes into the bake's picture in My Bakery.
  if (spreading.delete(e.pointerId)) keep()
  fill.end(e.pointerId)
  folder.end(e.pointerId)
  shaper.end(e.pointerId)
  cutEnd(e.pointerId)
  clay.end(e.pointerId)
}
let prev = 0
function animate(t: number) {
  draws++
  const dt = Math.min(0.05, (t - prev) * 0.001)
  prev = t
  update(t, dt)
  folder.frame(dt)
  if ((stage === 'bake' || stage === 'photo') && loafed()) turnShadows()
  // The pin rolls first, the dough eases toward what that left, and what
  // is shown of it is kept under the barrel.
  const rolled = !!roll?.frame(dt)
  if (roll?.rolled()) sheet.changed()
  const moved = clay.step(dt)
  if (moved) folder.sync(dt)
  roll?.fit()
  if (rolled) dirty = true
  sheet.frame(dt, moved, !!roll?.holds.size)
  const filled = fill.frame(dt)
  const changed = moved || filled || dirty
  weather.draw(t)
  const breathing = breathe(t, stage, changed, displayed)
  if (!changed && !breathing) return
  if (!changed) {
    const k = Math.max(innerWidth / 1672, innerHeight / 941)
    renderer.setScissor(
      innerWidth / 2 + (bowlX(76) - 836) * k,
      innerHeight / 2 + (470.5 - bowlY(318.5)) * k,
      404 * bowlScale * k,
      192 * bowlScale * k,
    )
    renderer.setScissorTest(true)
  }
  dirty = false
  draw()
  renderer.setScissorTest(false)
}
/** Draws the dough's scene, then any props over it. */
function draw() {
  if (halved) {
    // Keep the proofing bowl registered to the kitchen photograph.
    camera.layers.set(3)
    renderer.render(scene, camera)
    camera.layers.enable(0)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(scene, boardCamera)
    renderer.autoClear = true
  } else renderer.render(scene, camera)
  if (!kit || stage === 'bake' || halved) return
  renderer.autoClear = false
  renderer.render(kit.scene, camera)
  renderer.autoClear = true
}
renderer.setAnimationLoop(animate)

const cursors = [0, 1].map(() => {
  const dot = new T.Mesh(
    new T.SphereGeometry(0.077, 22, 12),
    new T.MeshBasicMaterial({
      color: 0xff9746,
      transparent: true,
      opacity: 0.87,
      depthTest: false,
    }),
  )
  dot.renderOrder = 10
  dot.visible = false
  scene.add(dot)
  const ring = new T.Mesh(
    new T.TorusGeometry(0.112, 0.011, 8, 36),
    new T.MeshBasicMaterial({
      color: 0xfff7d8,
      depthTest: false,
      transparent: true,
    }),
  )
  ring.quaternion.copy(camera.quaternion)
  dot.add(ring)
  return dot
})
function cursor(id: number, x: number, y: number) {
  const hit = clay.cast(x, y)
  const dot = cursors[id]
  dot.visible = true
  dot.position.copy(
    hit?.point ?? new T.Vector3(2 * x - 1, 1 - 2 * y, 0).unproject(camera),
  )
}

const recognizers = [new Gesture(), new Gesture()]
// Gesture 2.0, tried with ?g2 in the address: a hand hovers until it comes
// down on the dough, and a hand lost for a moment keeps what it was doing.
const readers = [new Gesture2(), new Gesture2()]
let angle: number | undefined
function onHands(h: Map<number, Hand>, time = performance.now()) {
  dirty = true
  const info = h.size ? (g2 ? 'Open hand hovers' : 'Point or pinch') : 'Raise your hand'
  if (el('camInfo').textContent !== info) el('camInfo').textContent = info
  if (picker.open() || document.querySelector('dialog[open]')) h = new Map()
  const actions = recognizers.map((recognizer, id) => {
    const hand = h.get(id)
    cursors[id].visible = false
    const seen = g2 ? readers[id].read(hand, time) : hand && recognizer.read(hand)
    if (!seen) {
      recognizers[id] = new Gesture()
      handGone(id)
      clay.end(-1 - id)
      cutEnd(-1 - id)
      sheet.end(-1 - id)
      fill.end(-1 - id)
      folder.end(-1 - id)
      shaper.end(-1 - id)
      return
    }
    if ('aim' in seen) {
      // The cursor stays where the hand aimed while it comes down; its ring
      // closes in as the hand nears the dough.
      const kneading = stage === 'knead'
      cursor(id, seen.aim.x, kneading ? seen.aim.y : seen.y)
      cursors[id].material.color.setHex(seen.touching ? 0xed6328 : 0xffb348)
      const ring = cursors[id].children[0] as (typeof cursors)[number]
      ring.scale.setScalar(kneading ? 1 + 1.5 * seen.height : 1)
      ring.material.opacity = kneading ? 1 - 0.55 * seen.height : 1
      return seen
    }
    cursor(id, seen.x, seen.y)
    cursors[id].material.color.setHex(seen.tool ? 0xed6328 : 0xffb348)
    return seen
  })
  if (g2) seenAs(actions, time)
  const [a, b] = actions
  if (a?.pose === 'open' && b?.pose === 'open' && !timed(stage) && stage !== 'stretch' && stage !== 'fill' && stage !== 'fold' && stage !== 'shape') {
    clay.end(-1)
    clay.end(-2)
    handGone(0)
    handGone(1)
    const next = Math.atan2((b.y - a.y) * innerHeight, (b.x - a.x) * innerWidth)
    // With gesture 2.0 the dough turns as far as the hands do.
    if (angle !== undefined && !halved) loaf.rotation.y += turn(angle, next) * (g2 ? 1 : 1.8)
    angle = next
    return
  }
  angle = undefined
  actions.forEach((action, i) => {
    if (!action) return
    const { x, y } = action,
      id = -1 - i
    // A hand out of sight for a moment keeps hold of what it had.
    if ('lost' in action && action.lost) return
    if ('aim' in action && stage === 'knead') return kneadHand(id, action)
    // The steps after Knead have gestures of their own (moves.ts).
    const hand = h.get(i)
    if ('aim' in action && hand) return handMove(i, hand, action, time)
    if (stage === 'score' && mode === 'cut') {
      clay.end(id)
      if (!['pinch', 'point'].includes(action.pose)) cutEnd(id)
      else if (drawing.has(id)) cutMove(id, x, y)
      else cutStart(id, x, y)
      return
    }
    cutEnd(id)
    if (stage === 'stretch') {
      // A fist or a pointing finger presses; a pinch takes hold of the
      // dough to pull it, or to close a thin spot.
      const want: Move | 'grab' | undefined =
        action.pose === 'pinch'
          ? 'grab'
          : action.pose === 'fist' || action.pose === 'point'
            ? 'press'
            : undefined
      // With the rolling pin out, a fist takes hold of it.
      const rolls = inHand === 'pin' && action.pose === 'fist'
      if (!rolls) roll?.end(id)
      else if (!roll?.holds.has(id)) rollStart(id, x, y)
      else roll.move(id, x, y)
      const held = sheet.holds.get(id)
      if (held && (rolls || !want || (want === 'press') !== (held.move === 'press')))
        sheet.end(id)
      if (rolls || (inHand === 'pin' && want === 'press')) return
      if (want && !sheet.holds.has(id)) stretchStart(id, x, y, want)
      else if (want) sheet.move(id, x, y)
      return
    }
    sheet.end(id)
    roll?.end(id)
    if (stage === 'fill') {
      // A pinch or a pointing finger over the sheet sprinkles or spreads.
      const down = action.pose === 'pinch' || action.pose === 'point'
      if (!down) fill.end(id)
      else if (!fill.holds.has(id)) fillStart(id, x, y)
      else fill.move(id, x, y)
      return
    }
    fill.end(id)
    if (stage === 'fold') {
      // A pinch, a fist or a pointing finger takes hold of the dough.
      const down = ['pinch', 'point', 'fist'].includes(action.pose)
      if (!down) folder.end(id)
      else if (!folder.holds.has(id)) foldStart(id, x, y)
      else folder.move(id, x, y)
      return
    }
    folder.end(id)
    if (stage === 'shape') {
      // A pinch, a fist or a pointing finger takes hold of the dough.
      const down = ['pinch', 'point', 'fist'].includes(action.pose)
      if (!down) shaper.end(id)
      else if (!shaper.holds.has(id)) shapeStart(id, x, y)
      else shaper.move(id, x, y)
      return
    }
    shaper.end(id)
    const tool: Tool | undefined =
      stage === 'knead'
        ? 'tool' in action
          ? action.tool
          : undefined
        : stage === 'score' && ['pinch', 'point', 'fist'].includes(action.pose)
          ? mode === 'glaze'
            ? 'glaze'
            : 'dust'
          : undefined
    if (clay.strokes.get(id)?.tool !== tool) clay.end(id)
    if (!tool) return
    if (!clay.strokes.has(id)) begin(id, tool, x, y)
    else {
      const s = clay.strokes.get(id)!
      if (tool === 'poke' && Math.hypot(s.screen.x - x, s.screen.y - y) < 0.012)
        return
      if (tool === 'flatten' && s.depth > 0.24) return
      clay.move(id, x, y)
    }
  })
}

/** Kneading with gesture 2.0. A flat palm pressed down flattens the dough as
 *  far as the hand goes down and stops when it lifts; a pointing finger or a
 *  fist does nothing until it dips, then leaves one pit; a pinch takes hold
 *  and the dough follows it up and sideways. */
const pressed = new Map<number, number>()
function kneadHand(id: number, r: Reading) {
  const { x, y } = r.aim
  const tool = clay.strokes.get(id)?.tool
  if (r.pose === 'pinch') {
    if (tool !== 'pull') {
      clay.end(id)
      begin(id, 'pull', r.x, r.y)
    } else clay.move(id, r.x, r.y)
    return
  }
  if (r.pose === 'flat' && r.touching) {
    if (tool !== 'flatten') {
      clay.end(id)
      begin(id, 'flatten', x, y)
    } else {
      // Only going further down presses further.
      const more = r.drop - (pressed.get(id) ?? r.drop)
      if (more > 0) clay.move(id, x, y, false, 1, Math.min(0.15, more * 1.7))
    }
    pressed.set(id, r.drop)
    return
  }
  clay.end(id)
  if (!r.dip || (r.pose !== 'point' && r.pose !== 'fist')) return
  const punch = r.pose === 'fist'
  begin(id, punch ? 'press' : 'poke', x, y)
  clay.move(id, x, y, false, 1, punch ? 0.3 : Math.min(0.2, r.dip * 0.3))
  clay.end(id)
  // A punch lets the air out: the whole dough sinks a little.
  if (punch && clay.begin(id, 'flatten', x, y)) clay.end(id)
}
/** With ?g2 a label in the corner says what the game takes each hand to be
 *  doing, how many times a second the hands are read and the screen drawn. */
const tag = document.createElement('div')
tag.id = 'seen'
tag.className = 'paper'
tag.hidden = true
if (g2) document.body.append(tag)
let reads = 0,
  draws = 0,
  counted = 0,
  rates = ''
function seenAs(hands: ({ pose: string } | undefined)[], time: number) {
  reads++
  if (!counted) counted = time
  if (time - counted >= 1000) {
    rates = `hands ${Math.round((reads * 1000) / (time - counted))} fps · screen ${Math.round((draws * 1000) / (time - counted))} fps`
    reads = draws = 0
    counted = time
  }
  // After Knead a hand at work is named by what it does (moves.ts).
  const names = hands.flatMap((r, i) =>
    r && 'aim' in r ? [(stage !== 'knead' && working[i].name) || label(r as Reading)] : [],
  )
  const two = names.length === 2 && hands.every((r) => r?.pose === 'open')
  const text = (two ? 'Turn' : names.join(' · ') || 'No hand') + '\n' + rates
  if (tag.textContent !== text) tag.textContent = text
  tag.hidden = camState !== 'on'
}
// Gestures 2.0 for the steps after Knead (moves.ts). An open hand only
// hovers; a flat hand, a fist or a loosely curled hand works once it has
// come down on the dough; a pinch takes hold or sprinkles; straight
// fingers spread; a quick move of a hand on its edge cuts. Each calls the
// same starts and moves as the pointer.
const fresh = () => ({
  grips: new Grips(),
  swipe: new Swipe(),
  t: 0,
  does: undefined as Act | undefined,
  // How far down the picture the hand has been since it began this.
  deep: 0,
  // This slash has made its cut: one cut to a slash. And where the blade
  // was at the last reading, while it slashes.
  cut: false,
  swept: undefined as [number, number] | undefined,
  // What it is doing, for the label in the corner.
  name: '',
})
const working = [fresh(), fresh()]
// The brush a pinch takes up at Dust & score when the blade was last in hand.
let brush: 'dust' | 'glaze' = 'dust'
/** A hand lets go of whatever it was doing. */
function letGo(id: number) {
  clay.end(id)
  cutEnd(id)
  sheet.end(id)
  roll?.end(id)
  fill.end(id)
  folder.end(id)
  shaper.end(id)
  if (stroke?.id === id) endStroke()
  if (spreading.delete(id)) keep()
}
/** A hand out of sight, or busy turning the dough, lets go and starts over. */
function handGone(i: number) {
  if (!working[i].t) return
  letGo(-1 - i)
  working[i] = fresh()
}
/** One hand's part in the step. */
function handMove(i: number, hand: Hand, seen: Reading, time: number) {
  const r = working[i],
    id = -1 - i,
    dt = Math.min(1, Math.max(0.008, (time - r.t) / 1000))
  r.t = time
  const grip = r.grips.read(hand, seen.pose, seen.size, dt),
    [x, y] = grip === 'two' ? tips(hand) : [seen.x, seen.y]
  const swiping = grip === 'blade' && r.swipe.read(x, y, seen.size, dt)
  if (grip !== 'blade') r.swipe.reset()
  if (!swiping) {
    r.cut = false
    r.swept = undefined
  }
  if (stage === 'score' && mode !== 'cut') brush = mode
  const now = { due: folder.now.log ? undefined : due(folder.now), laid, pin: inHand === 'pin' }
  const does = timed(stage) || plated ? undefined : act(stage, grip, seen.touching, now)
  if (does !== r.does) {
    letGo(id)
    r.does = does
    r.deep = y
  }
  // A hand pushed down stays where it was aimed: from then on, down the
  // picture is down onto the dough. A hand rolling or drawing the dough
  // toward the player takes it along, and never back.
  const top = seen.aim.y,
    deep = (r.deep = Math.max(r.deep, y))
  let at: [number, number] = [x, y],
    name = does ? actNames[does] : grip === 'two' ? 'Two fingers' : '',
    busy = !!does
  if (does === 'press') {
    at = [x, top]
    if (stage === 'stretch') {
      if (!sheet.holds.has(id)) stretchStart(id, x, top, 'press')
      else sheet.move(id, x, top)
      busy = sheet.holds.has(id)
    } else {
      if (!folder.holds.has(id)) foldStart(id, x, top)
      else folder.move(id, x, top)
      busy = folder.holds.has(id)
    }
  } else if (does === 'pin') {
    // A fist grips the pin; it goes away and back with the hand.
    if (!roll?.holds.has(id)) rollStart(id, x, y)
    else roll.move(id, x, y)
    busy = !!roll?.holds.has(id)
  } else if (does === 'pull') {
    if (!sheet.holds.has(id)) stretchStart(id, x, y, 'grab')
    else sheet.move(id, x, y)
    const move = sheet.holds.get(id)?.move
    name = move === 'mend' ? 'Mend' : move === 'press' ? 'Press' : name
    busy = !!move
  } else if (does === 'fold') {
    if (!folder.holds.has(id)) foldStart(id, x, y)
    else folder.move(id, x, y)
    busy = folder.holds.has(id)
  } else if (does === 'roll' || does === 'tighten') {
    // It takes hold where it has come down, or failing that where it set off.
    const part = does === 'roll' ? folder : shaper,
      start = does === 'roll' ? foldStart : shapeStart
    at = [x, deep]
    if (part.holds.has(id)) part.move(id, x, deep)
    else {
      start(id, x, y)
      if (!part.holds.has(id)) start(id, x, top)
    }
    busy = part.holds.has(id)
  } else if (does === 'sprinkle' || does === 'spread') {
    if (stage === 'photo') {
      if (settled) spreadAt(id, x * innerWidth, y * innerHeight)
      busy = spreading.has(id)
    } else {
      // The hand's shape picks the tool: no need to press Sprinkle or Spread.
      if (scoop !== does) setScoop(does)
      if (!fill.holds.has(id)) fillStart(id, x, y)
      else fill.move(id, x, y)
      busy = fill.holds.has(id)
    }
  } else if (does === 'dust') {
    if (mode === 'cut') setMode(brush)
    const tool: Tool = mode === 'glaze' ? 'glaze' : 'dust'
    if (!clay.strokes.has(id)) begin(id, tool, x, y)
    else clay.move(id, x, y)
    if (tool === 'glaze') name = 'Glaze'
    busy = clay.strokes.has(id)
  } else if (does === 'slash') {
    // Held still the blade only aims; a quick move across the dough cuts.
    busy = swiping
    if (!swiping) {
      cutEnd(id)
      if (stroke?.id === id) endStroke()
    } else if (stage === 'score') {
      if (mode !== 'cut') setMode('cut')
      // A slash is quick: the blade is followed along the whole way it has
      // come since the last reading, from where the hand set off, so the
      // cut runs from one edge of the dough to the other.
      const [px, py] = r.swept ?? r.swipe.from
      for (let k = 1; k <= 10; k++) {
        const qx = px + ((x - px) * k) / 10,
          qy = py + ((y - py) * k) / 10
        if (drawing.has(id)) cutMove(id, qx, qy)
        else if (!r.cut) {
          cutStart(id, qx, qy)
          r.cut = drawing.has(id)
        }
      }
      r.swept = [x, y]
    } else if (stroke?.id === id) {
      stroke.to = [x * innerWidth, y * innerHeight]
      showStroke()
    } else if (!r.cut && !stroke && settled && !laid && cuts.length < mostCuts) {
      r.cut = true
      const [fx0, fy0] = r.swipe.from
      stroke = { id, from: [fx0 * innerWidth, fy0 * innerHeight], to: [x * innerWidth, y * innerHeight] }
      showStroke()
    }
  }
  cursor(i, ...at)
  cursors[i].material.color.setHex(busy ? 0xed6328 : 0xffb348)
  // Named only while it is at work; otherwise the label says the pose.
  r.name = busy || grip === 'two' ? name : ''
}

const { bowl, fabric, drape } = proofBowl(scene)
/** The rolled-up log, put in the bowl to rise, relaxes into a round of
 *  dough about the size the kneaded ball was. */
function relax() {
  const xyz = clay.rest,
    cos = Math.cos(loaf.rotation.y),
    sin = Math.sin(loaf.rotation.y)
  const lo = [9, 9, 9],
    hi = [-9, -9, -9]
  for (let i = 0; i < xyz.length; i += 3) {
    // Square to the table: the log lies across it whichever way the dough
    // had been turned.
    const x = xyz[i] * cos + xyz[i + 2] * sin,
      z = -xyz[i] * sin + xyz[i + 2] * cos
    xyz[i] = x
    xyz[i + 2] = z
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], xyz[i + k])
      hi[k] = Math.max(hi[k], xyz[i + k])
    }
  }
  const want = [3.1, 1.6, 2.9]
  for (let i = 0; i < xyz.length; i += 3) {
    xyz[i] = ((xyz[i] - (lo[0] + hi[0]) / 2) * want[0]) / (hi[0] - lo[0])
    xyz[i + 1] = lo[1] + ((xyz[i + 1] - lo[1]) * want[1]) / (hi[1] - lo[1])
    xyz[i + 2] = ((xyz[i + 2] - (lo[2] + hi[2]) / 2) * want[2]) / (hi[2] - lo[2])
  }
  loaf.rotation.y = 0
  clay.restore(xyz)
}
const riseFrom: [number, number] = [0.81, 0.72],
  riseTo: [number, number] = [1.06, 1.11]
let riseFit = 1
const centre = new T.Vector3(),
  up = new T.Vector3(0, 1, 0)
// Scale the rising dough and seat it in the bowl so no part pokes through.
function rise(p: number) {
  const s = riseFit * (riseFrom[0] + (riseTo[0] - riseFrom[0]) * p),
    sy = riseFit * (riseFrom[1] + (riseTo[1] - riseFrom[1]) * p)
  batch?.rise(p, clay.rest, riseFit, riseFrom, riseTo)
  loaf.scale.set(s, sy, s)
  const { cx, cz, lift } = settle(clay.rest, s, sy)
  centre.set(-cx * s, 0, -cz * s).applyAxisAngle(up, loaf.rotation.y)
  loaf.position.set(centre.x, lift, centre.z)
}
// Rest the cloth on the dough's actual top so the rising dough lifts it
// instead of poking through. Both the shown and the target dough shapes are
// used, since the mesh may still be easing toward its smoothed shape.
const under = new Float32Array(dough.pos.array.length * 2),
  toCloth = new T.Matrix4(),
  p3 = new T.Vector3()
function cover() {
  bowl.updateMatrixWorld(true)
  loaf.updateMatrixWorld(true)
  toCloth.copy(fabric.matrixWorld).invert().multiply(loaf.matrixWorld)
  const shown = dough.pos.array,
    half = shown.length
  for (let i = 0; i < half; i += 3) {
    p3.fromArray(shown, i).applyMatrix4(toCloth).toArray(under, i)
    p3.fromArray(clay.rest, i).applyMatrix4(toCloth).toArray(under, half + i)
  }
  const pos = fabric.geometry.getAttribute('position') as T.BufferAttribute
  tent(drape, under, pos.array as Float32Array)
  pos.needsUpdate = true
  fabric.geometry.computeVertexNormals()
}
mount()

const portraitRoom = matchMedia('(max-width:680px) and (min-height:541px)')
const picker = kitchenPicker(updateKitchen, pause)
const weather = windowWeather()
const fx = effects()
const room = el('room') as HTMLCanvasElement
const backdrop = () => background(picker.month(), portraitRoom.matches, stage === 'bake')
let ready = Promise.resolve()
let requested = ''
let displayed = ''
let kit: Awaited<ReturnType<typeof import('./props').props>> | undefined,
  roll: ReturnType<typeof rolling> | undefined,
  inHand: 'pin' | 'hands' = 'hands'
button('Roll').disabled = true
import('./props').then(async ({ props }) => {
  kit = await props(renderer)
  roll = rolling(dough, clay, camera, kit, () => remember(snapshot()))
  roll.resize(innerWidth, innerHeight)
  button('Roll').disabled = false
  dirty = true
}).catch(() => console.warn('Rolling pin unavailable. Hand stretching remains available.'))
const trim = new Image()
trim.src = './props/pantry.webp'
const corner = trim.decode().then(() => trim).catch(() => undefined)
const oven = new Image()
oven.src = './oven.webp'
let started = 0,
  progress = 0,
  camState = 'off',
  touched = false
type Snapshot = {
  xyz: Float32Array
  coat: Float32Array
  tone: Float32Array
  finish: Finish
  fill: Filling
  fold: Folded
  shaped: Shaped
  rot: number
}
const snapshots: Partial<Record<Step, Snapshot>> = {},
  history: Snapshot[] = []
// The bake in the making is kept in this browser (see `stash`), but not
// before the one kept earlier has been looked at, nor while it is being
// picked up.
let stashing = false,
  resuming = false,
  stashSoon = 0
// Which powders and glaze ended up on the dough.
const toppingsUsed = () => [...finish.powders, ...(finish.glaze ? [finish.glaze] : [])]
function selectDough(f: Flavour) {
  recipe.flavour = f
  dough.tint(flavours[f])
  el('flavourName').textContent = flavours[f].name
  el('recipeButton').style.setProperty('--flavour', flavours[f].swatch)
  for (const name of Object.keys(flavours))
    button('f-' + name).setAttribute('aria-pressed', String(name === f))
  dirty = true
}
function snapshot() {
  return {
    xyz: clay.rest.slice(),
    coat: dough.seasoning.array.slice() as Float32Array,
    tone: dough.tone.array.slice() as Float32Array,
    finish: { ...finish, powders: [...finish.powders], cuts: [...finish.cuts] },
    fill: fill.copy(),
    fold: folder.copy(),
    shaped: shaper.copy(),
    rot: loaf.rotation.y,
  }
}
function restore(s: Snapshot) {
  clay.restore(s.xyz)
  if (stage === 'stretch') sheet.show(true)
  roll?.reseat()
  fill.set(s.fill)
  folder.set(s.fold)
  shaper.set(s.shaped)
  dough.seasoning.array.set(s.coat)
  dough.tone.array.set(s.tone)
  dough.seasoning.needsUpdate = dough.tone.needsUpdate = true
  finish = { ...s.finish, powders: [...s.finish.powders], cuts: [...s.finish.cuts] }
  drawing.clear()
  showFinish()
  loaf.rotation.y = s.rot
  if (stage === 'score' || stage === 'fill') kinds()
  dirty = true
}
/** Keeps the dough as it was before a stroke, for Undo. */
function remember(save: Snapshot) {
  dirty = true
  history.push(save)
  if (history.length > 24) history.shift()
  touched = true
  el('hint').hidden = true
  button('undo').disabled = false
  stashSoon ||= setTimeout(stash, 1500, false)
}
function begin(id: number, tool: Tool, x: number, y: number) {
  const save = tool !== 'rotate' && clay.cast(x, y) ? snapshot() : null
  if (!clay.begin(id, tool, x, y)) return
  if (save) {
    if (stage === 'knead') fx.dust(x, y)
    if (tool === 'dust') {
      fx.dust(x, y, powders[powder].swatch)
      if (!finish.powders.includes(powder)) finish.powders.push(powder)
    }
    if (tool === 'glaze' && finish.glaze !== glaze) {
      finish.glaze = glaze
      showFinish()
    }
    remember(save)
  }
}
// Stretching: a drag presses the dough flat, pulls it out or pinches a thin
// spot shut, depending on where it starts.
function stretchStart(id: number, x: number, y: number, want?: Move | 'grab') {
  const save = snapshot()
  if (!sheet.begin(id, x, y, want)) return
  remember(save)
  fx.dust(x, y)
}
// Rolling: drag in any direction across the dough.
function rollStart(id: number, x: number, y: number) {
  if (!roll?.out()) return
  if (!roll.begin(id, x, y)) return
  fx.dust(x, y)
}
/** Takes up the rolling pin or puts it away for the hands. */
function setTool(t: typeof inHand) {
  inHand = t
  document.body.dataset.pin = String(t === 'pin')
  for (const [id, is] of [['Roll', 'pin'], ['Hands', 'hands']])
    button(id).setAttribute('aria-pressed', String(is === t))
  if (stage !== 'stretch') return
  sheet.holds.forEach((_, id) => sheet.end(id))
  if (t === 'pin') {
    roll?.take()
    toast('Drag in any direction to roll. Choose Hands to put it back.')
  } else roll?.putAway()
  told = ''
  sheet.changed()
  guidance(stage, camState === 'on', g2)
  dirty = true
}
// Filling: a drag lets the chosen sprinkles fall, or spreads the chosen
// paste, where it goes over the sheet.
function fillStart(id: number, x: number, y: number) {
  if (scoop === 'sprinkle' && !mayAdd(fill.now, sprinkle)) {
    toast(
      fill.now.pieces.length < 100
        ? 'Two kinds of sprinkles is plenty. Pick one already on the dough.'
        : 'The sheet is full. Any more would fall out when it is rolled.',
    )
    return
  }
  const save = snapshot()
  if (!fill.begin(id, x, y, scoop === 'sprinkle' ? { sprinkle } : { spread })) return
  remember(save)
  kinds()
}
// Folding: a drag makes whichever move is due, in order: the left third
// over the middle, the right third over that, a press, the roll.
function foldStart(id: number, x: number, y: number) {
  const save = snapshot()
  if (!folder.begin(id, x, y)) return
  remember(save)
}
const foldWords: Record<string, string> = {
  left: 'Fold the left side over the middle',
  right: 'Now fold the right side over',
  press: 'Press it down',
  roll: 'Roll it up toward you',
}
/** Says how the folding is coming along, takes the filling with the dough,
 *  and unlocks the next step once the roll is tucked. */
function folded(f: Folded, tucked: boolean) {
  if (stage !== 'fold') return
  dirty = true
  // Inside the finished roll nothing of the filling shows.
  fill.show(!f.log, false, folder.place)
  fill.arrange()
  const words = f.log ? 'A neat roll!' : foldWords[due(f) ?? 'roll']
  if (words !== told) el('progress').querySelector('span')!.textContent = told = words
  el('progress').querySelector('i')!.style.width = (f.left + f.right + f.press + f.roll) * 25 + '%'
  button('next').disabled = !f.log
  if (tucked) {
    const at = new T.Vector3(folder.middle, 0.5, 0).project(camera)
    fx.dust(at.x * 0.5 + 0.5, 0.5 - at.y * 0.5)
  }
}
// Shaping: each drag toward the player draws the dough's skin tighter.
function shapeStart(id: number, x: number, y: number) {
  const save = snapshot()
  if (!shaper.begin(id, x, y)) return
  remember(save)
  fx.dust(x, y)
}
/** Says how tight the loaf is drawn, and which loaf it is. */
function shaped(s: Shaped) {
  if (stage !== 'shape') return
  batch?.shape(clay.rest)
  dirty = true
  const words =
    s.tight >= 0.98
      ? 'Smooth and tight!'
      : s.tight >= taut
        ? 'Nearly there. A few more pulls'
        : s.tight > 0.02
          ? 'Keep drawing it toward you'
          : 'Drag the dough toward you to tighten it'
  if (words !== told) el('progress').querySelector('span')!.textContent = told = words
  el('progress').querySelector('i')!.style.width = s.tight * 100 + '%'
  for (const name of ['Round', 'Oval'])
    button(name).setAttribute('aria-pressed', String(name.toLowerCase() === s.kind))
}
/** The dough has been shaped into a loaf in this bake: after the Shape
 *  step of the full bake. */
const loafed = () => steps.includes('shape') && at > steps.indexOf('shape')
/** The loaf in its basket, `p` of the way through its proof. */
function proofing(p: number) {
  const { kind, tight } = shaper.now
  batch?.proof(p, shaper.now)
  const fit = nest(dough.unit, clay.rest, kind, tight, p)
  clay.restore(clay.rest)
  // The wall shades the dough's sides, and less of it as it fills the
  // basket.
  const u = dough.material.uniforms
  u.sunk.value = fit.shoulder
  u.shade.value = 0.62 - 0.2 * p
  u.nook.value.set(baskets[kind].a, baskets[kind].b, baskets[kind].high, baskets[kind].square)
  // Between the dough and the wall it is dark, most of all against the
  // dough.
  const room = baskets[kind],
    gap = fit.wall
  inBasket.scale.set(room.a * gap, room.b * gap, 1)
  inBasket.position.y = fit.shoulder - 0.05
  inBasket.material.uniforms.core.value = (0.96 * fit.reach) / gap
  inBasket.material.uniforms.power.value = 0.6
}
/** The proofed loaf turned out of its basket onto the table, smooth side
 *  up, with the cane's rings left on it in flour. */
function turnOut() {
  const { kind, tight } = shaper.now,
    xyz = clay.rest
  form(dough.unit, xyz, kind, tight)
  clay.restore(xyz)
  finish = { powders: ['flour'], glaze: null, cuts: [] }
  showFinish()
}
/** The fixed round shadows were made for the kneaded ball; under a loaf
 *  they take its length and width, and turn with it. */
function loafShadows() {
  if (!loafed() || (stage !== 'bake' && stage !== 'photo')) {
    for (const s of [...shadows, touch, onDish, cast]) s.rotation.z = 0
    return
  }
  const [ax, , az] = measures(shaper.now.kind, shaper.now.tight)
  if (stage === 'bake')
    shadows.forEach((s) => s.scale.set((loaf.scale.x * ax) / 1.63, (loaf.scale.x * az) / 1.515, 1))
  else for (const s of [touch, onDish, cast]) s.scale.y = (s.scale.x * az) / ax
  turnShadows()
}
function turnShadows() {
  for (const s of [...shadows, touch, onDish, cast]) s.rotation.z = loaf.rotation.y
}
let told = ''
/** Says how the sheet is coming along, and unlocks the next step. */
function report(r: Report) {
  if (stage !== 'stretch') return
  const words = r.holes
    ? 'It tore! Drag over the hole to pinch it shut'
    : r.sheer
      ? 'Getting thin there. Pull gently'
      : r.done >= 1
        ? 'A fine sheet!'
        : inHand === 'pin'
          ? r.flat
            ? 'Roll toward the edges'
            : 'Roll the dough flat'
          : !r.flat
            ? 'Press the dough flat'
            : 'Gently stretch the edges'
  if (words !== told) el('progress').querySelector('span')!.textContent = told = words
  el('progress').querySelector('i')!.style.width = r.done * 100 + '%'
  if (sheetDone !== r.done >= 1) {
    sheetDone = r.done >= 1
    button('next').disabled = !sheetDone
  }
}
// Scoring: a drag across the dough with the blade is one cut. It follows the
// pointer as it is drawn, and stays if it is long enough.
const onDough = (x: number, y: number) => {
  const hit = clay.cast(x, y)
  return hit && (loaf.worldToLocal(hit.point.clone()).toArray() as P3)
}
function cutStart(id: number, x: number, y: number) {
  const p = onDough(x, y)
  if (!p || drawing.has(id)) return
  if (finish.cuts.length + drawing.size >= maxCuts) {
    if (id >= 0) toast('Five cuts is as many as a loaf takes.')
    return
  }
  remember(snapshot())
  drawing.set(id, [p])
}
function cutMove(id: number, x: number, y: number) {
  const path = drawing.get(id),
    p = onDough(x, y)
  if (!path) return
  // Off the edge of the dough the blade lifts, and the cut ends there.
  if (!p) return cutEnd(id)
  const last = path[path.length - 1]
  if (Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) < 0.03) return
  path.push(p)
  showFinish()
}
function cutEnd(id: number) {
  const path = drawing.get(id)
  if (!path) return
  drawing.delete(id)
  if (cutVerdict(path, finish.cuts.length) === 'ok') {
    finish.cuts.push(resample(path))
  } else {
    history.pop()
    button('undo').disabled = !history.length
    toast('Drag a longer line across the dough to cut it.')
  }
  showFinish()
  kinds()
}
function undo() {
  const s = history.pop()
  if (s) {
    restore(s)
    button('undo').disabled = !history.length
  }
}
function setCam(s: string, reason?: string) {
  camState = s
  const busy = s === 'asking' || s === 'loading',
    live = s === 'on'
  el('preview').hidden = !live
  el('showCam').hidden = true
  button('cam').innerHTML =
    icon(live ? 'Video' : busy ? 'LoaderCircle' : 'VideoOff', 20) +
    (live
      ? 'Turn camera off'
      : busy
        ? s === 'asking'
          ? 'Cancel camera'
          : 'Loading hands…'
        : 'Enable camera')
  button('cam').title = live
    ? 'Turn camera off'
    : busy
      ? 'Cancel camera startup'
      : 'Use your hands'
  button('cam').classList.toggle('live', live)
  guidance(stage, live, g2)
  if (reason) toast(reason, 5500)
  el('hint').querySelector('span')!.textContent = live
    ? g2
      ? 'Palm down, push down'
      : 'Point to press'
    : 'Drag to knead'
  if (live)
    toast(
      g2
        ? 'Raise your hand. An open hand only moves the cursor: turn your palm down and push down to press the dough.'
        : 'Raise your hand, then point at the dough to press it.',
      g2 ? 7000 : 5200,
    )
  else tag.hidden = true
}
const webcam = cameraInput(
  document.querySelector('video')!,
  el('overlay') as HTMLCanvasElement,
  setCam,
  onHands,
  g2 ? 300 : 0,
)
setCam('off')
button('cam').onclick = () => {
  if (camState !== 'off') webcam.stop()
  else webcam.start()
}
button('hideCam').onclick = () => {
  el('preview').hidden = true
  el('showCam').hidden = false
}
button('showCam').onclick = () => {
  el('showCam').hidden = true
  el('preview').hidden = false
}
function setMode(m: Mode) {
  mode = m
  for (const [id, is] of [['Dust', 'dust'], ['Glaze', 'glaze'], ['Score', 'cut']])
    button(id).setAttribute('aria-pressed', String(is === m))
  canvas.classList.toggle('blade', m === 'cut' && stage === 'score')
  kinds()
}
function setScoop(m: typeof scoop) {
  scoop = m
  for (const [id, is] of [['Sprinkle', 'sprinkle'], ['Spread', 'spread']])
    button(id).setAttribute('aria-pressed', String(is === m))
  fill.show(stage === 'fill', m === 'spread')
  kinds()
}
/** Fills the row of powders or glazes, or the cut counter, for the mode;
 *  at the Fill step, the sprinkles or pastes. */
function kinds() {
  if (stage === 'fill') {
    const sprinkling = scoop === 'sprinkle'
    drawKinds(
      sprinkling ? sprinkles : spreads,
      sprinkling ? sprinkle : spread,
      0,
      0,
      (k) => {
        if (sprinkling) sprinkle = k as Sprinkle
        else {
          // One paste to a sheet: what is already spread changes with it.
          spread = k as Spread
          if (fill.now.strokes.length) {
            remember(snapshot())
            fill.set({ ...fill.now, spread })
          }
        }
        kinds()
      },
      // A third kind of sprinkle can't go on.
      (k) => sprinkling && !mayAdd(fill.now, k as Sprinkle) && fill.now.pieces.length < 100,
    )
    return
  }
  drawKinds(
    mode === 'dust' ? powders : mode === 'glaze' ? glazes : null,
    mode === 'dust' ? powder : glaze,
    finish.cuts.length,
    maxCuts,
    (k) => {
      if (mode === 'dust') {
        powder = k as Powder
        clay.powder.splice(0, 3, ...powders[powder].colour)
      } else glaze = k as Glaze
      kinds()
    },
  )
}
function view() {
  dirty = true
  el('recipeButton').hidden = stage !== 'knead'
  el('bakeName').textContent = full ? 'Full bake' : muffin ? 'Quick muffin' : 'Quick bread'
  // The full bake makes a loaf, shaped round or oval further on.
  el('pick').hidden = stage !== 'knead' || full
  el('shapeTools').hidden = stage !== 'shape'
  el('stretchTools').hidden = stage !== 'stretch'
  el('season').hidden = stage !== 'score'
  const topped = stage === 'photo' && laid && !plated
  const pieceRow = el('sliceList')
  button('cleanSlice').hidden = !topped || !dressed.has(active)
  button('cleanSlice').disabled = !settled
  updatePlateTools()
  const sliceButton = button('sliceButton')
  sliceButton.hidden = !topped && (!plated || plateMode !== 'Arrange')
  if (topped || plated) {
    const current = plated ? selected : active
    sliceButton.querySelector('span')!.textContent = 'Slice ' + (current + 1)
    sliceButton.disabled = !settled
    if (pieceRow.childElementCount !== pieces.length) {
      pieceRow.innerHTML = pieces.map((_, i) =>
        `<div><button class="piece">Slice ${i+1}<small></small></button><button class="include"></button></div>`
      ).join('')
    }
    Array.from(pieceRow.children).forEach((row, i) => {
      const b = row.querySelector('button')!
      const include = row.querySelector<HTMLButtonElement>('.include')!
      const present = !!servingPlate?.settings.has(i)
      b.querySelector('small')!.textContent = dressed.has(i) ? 'Topped' : 'Plain'
      b.setAttribute('aria-pressed', String(i === current))
      b.disabled = !settled || (plated && !present)
      b.onclick = () => plated ? choosePlated(i) : selectSlice(i)
      include.hidden = !plated
      include.disabled = !settled || (present && servingPlate!.settings.size === 1)
      include.setAttribute('aria-pressed', String(present))
      include.title = (present ? 'Remove slice ' : 'Add slice ') + (i + 1)
      include.setAttribute('aria-label', include.title)
      include.innerHTML = icon(present ? 'Check' : 'Plus', 16)
      include.onclick = () => includeSlice(i)
    })
  }
  el('fillTools').hidden = stage !== 'fill'
  el('touchTools').hidden = stage !== 'knead' || !fingers
  for (const [name, tool] of [['Press', 'press'], ['Pull', 'pull'], ['Smooth', 'smooth']] as const)
    button(name).setAttribute('aria-pressed', String(touchTool === tool))
  if (stage !== 'score' && stage !== 'fill' && !topped) {
    el('ingredient').hidden = el('cutCount').hidden = true
    el('kinds').hidePopover()
  }
  if (topped)
    drawKinds({ ...toppings, ...fruits }, topping, 0, 0, (k) => {
      topping = k as Topping | Fruit
      view()
    })
  button('slices').hidden = stage !== 'photo' || !halved || plateMode !== 'Arrange'
  button('slices').disabled = !settled
  const action = plated
    ? 'Edit'
    : laid
      ? 'Plate up · ' + plateSelection().length
      : 'Add toppings'
  button('slices').innerHTML = icon(plated ? 'Undo2' : laid ? 'Utensils' : 'Slice', 18) + action
  button('slices').setAttribute('aria-label', action)
  canvas.classList.toggle(
    'blade',
    (mode === 'cut' && stage === 'score') || (stage === 'photo' && (knife || !!halved) && !laid),
  )
  button('cut').hidden = stage !== 'photo' || plated
  button('cut').setAttribute('aria-pressed', String(knife && !halved))
  button('cut').innerHTML =
    icon(halved ? 'Undo2' : 'Slice', 18) +
    (halved ? 'Whole again' : knife ? 'Drag across it' : 'Cut it')
  // On a low, wide screen these buttons show only their icons.
  button('slices').title = action
  button('cut').title = halved ? 'Whole again' : knife ? 'Drag across it' : 'Cut it'
  el('hint').hidden = touched || stage !== 'knead'

  el('mode').hidden = stage !== 'knead'
  button('Full').setAttribute('aria-pressed', String(full))
  button('Quick').setAttribute('aria-pressed', String(!full))
  for (const name of ['Bread', 'Muffin'])
    button(name).setAttribute(
      'aria-pressed',
      String((name === 'Muffin') === muffin),
    )
  el('progress').hidden = !timed(stage) && !['stretch', 'fold', 'shape'].includes(stage)
  button('undo').hidden = !['knead', 'score', 'stretch', 'fill', 'fold', 'shape'].includes(stage)
  button('undo').disabled = !history.length
  button('sharePlate').hidden = !plated
  button('sharePlate').disabled = !settled
  button('photoButton').disabled = !settled
  button('photoButton').hidden = stage !== 'photo' || plateMode !== 'Arrange'
  markSteps(at)
  button('back').hidden = !canGoBack(steps, at)
  const lidOn = potted && !lifted
  const skipping = canSkip(stage, progress, lidOn)
  button('next').disabled =
    (stage === 'stretch' && !sheetDone) || (stage === 'fold' && !folder.now.log)
  canvas.classList.toggle('lid', lidOn && !skipping)
  const last = at === steps.length - 1
  button('next').classList.toggle('skip', skipping)
  button('next').innerHTML = skipping
    ? 'Skip' + icon('ChevronsRight', 18)
    : (last ? 'Bake again' : lidOn ? 'Lift the lid' : nextLabel[steps[at + 1]]) +
      icon(last ? 'RotateCcw' : lidOn ? 'ArrowUp' : 'ArrowRight', 18)
  if (stage === 'fill') el('stepNote').textContent = 'Spread or sprinkle'
  if (stage === 'score') el('stepNote').textContent = 'Drag to decorate'
  if (last) {
    if (plated || topped || halved || knife)
      el('stepName').textContent = plated ? plateMode : topped ? 'Toppings' : 'Slice'
    el('stepNote').textContent = plated ? (fingers ? 'Drag to move · arrows to turn' : 'Drag to move · Shift-drag to turn') : topped ? 'Drag to add toppings' : halved ? 'Cut again or decorate' : knife ? 'Draw a straight line' : 'Drag to turn'
    if (plateMode === 'Garnish') el('stepNote').textContent = 'Tap the plate to add or remove'
    if (plateMode === 'Eat') el('stepNote').textContent = 'Back to plate restores everything'
    button('cut').setAttribute('aria-label', button('cut').title)
    button('next').title = 'Bake again'
    button('reset').innerHTML = icon('RotateCcw') + 'Bake again'
  } else {
    button('next').removeAttribute('title')
    button('reset').innerHTML = icon('RotateCcw') + 'Start over'
  }
  document.body.dataset.stage = stage
  document.body.dataset.topping = String(topped)
  document.body.dataset.plated = String(plated)
  guidance(stage, camState === 'on', g2)
}
// What the Next button says when it leads to each step.
const nextLabel: Partial<Record<Step, string>> = {
  stretch: 'Stretch it',
  fill: 'Fill it',
  fold: 'Fold it',
  rise: 'Let it rise',
  shape: 'Shape it',
  proof: 'Proof it',
  score: 'Dust & score',
  bake: 'Bake',
  photo: 'Take out',
}
function go(next: number) {
  if (next === at && next !== 0) return
  card.close()
  for (const panel of document.querySelectorAll<HTMLElement>('#ui [popover]:popover-open'))
    panel.hidePopover()
  spin = 0
  mend(false)
  knife = false
  stroke = undefined
  showStroke()
  clay.strokes.clear()
  if (next < at) {
    const from = snapshotFor(steps, next)
    const saved = from && snapshots[from]
    if (saved) restore(saved)
  }
  if (next > at && !timed(stage)) snapshots[stage] = snapshot()
  for (const id of [...drawing.keys()]) cutEnd(id)
  if (next > at && stage === 'fill') recipe.fillings = fillers(fill.now)
  if (next > at && stage === 'shape') recipe.loaf = shaper.now.kind
  if (next > at && stage === 'score') {
    recipe.toppings = toppingsUsed()
    recipe.cuts = finish.cuts.length
  }
  const arrived = next > at
  at = next
  stage = steps[at]
  stretchingView = stage === 'stretch'
  resize()
  roll?.resize(innerWidth, innerHeight)
  started = performance.now()
  progress = 0
  history.length = 0
  el('toast').hidden = true
  bowl.visible = stage === 'rise'
  // The rolled dough goes into the bowl, where it relaxes into a round:
  // also when Back from the next step replays the rise.
  if (stage === 'rise' && steps[at - 1] === 'fold') relax()
  told = ''
  sheetDone = false
  // At the Fill step the sheet lies as it was stretched. Coming on from
  // Stretch it keeps its surface; coming back to it, it is laid out anew.
  if (stage === 'fill') sheet.show(true, !arrived, false)
  else if (stage === 'fold') {
    // Folded dough keeps the sheet's surface, and has the shadow of
    // whatever shape it is in.
    sheet.show(true, false, false)
    sheet.own()
  } else sheet.show(stage === 'stretch', true)
  // A loaf on the table has the shadow of its own shape.
  if (stage === 'shape' || (stage === 'score' && loafed())) sheet.own()
  // Coming back to it the filling is as it was left, and it goes on into
  // the folding; otherwise there is none.
  fill.set((stage === 'fill' && !arrived) || stage === 'fold' ? fill.now : noFilling())
  fill.show(stage === 'fill', scoop === 'spread')
  folder.show(stage === 'fold')
  if (stage === 'fold') {
    if (arrived) folder.start()
    folded(folder.now, false)
  }
  shaper.show(stage === 'shape')
  if (stage === 'shape') {
    if (arrived) shaper.start()
    shaped(shaper.now)
  }
  cane.show(stage === 'proof' ? shaper.now.kind : undefined)
  inBasket.visible = stage === 'proof'
  dough.material.uniforms.nook.value.setScalar(0)
  // Out of the basket the loaf wears the flour its cane left.
  const turned = loafed() && at > steps.indexOf('proof'),
    [ax, high, az] = measures(shaper.now.kind, shaper.now.tight)
  dough.material.uniforms.coil.value.set(ax, az, high, turned ? 1 : 0)
  // Out of its basket the loaf is turned over; coming back to Dust & score
  // from the oven it is as it was left.
  if (stage === 'score' && arrived && steps[at - 1] === 'proof') turnOut()
  updateKitchen()
  dough.material.uniforms.bake.value = dough.material.uniforms.sprung.value =
    stage === 'photo' ? 1 : 0
  dough.material.uniforms.fire.value = 0
  loaf.scale.setScalar(stage === 'photo' ? 1.14 : stage === 'score' ? 1.07 : 1)
  loaf.position.set(0, 0, 0)
  for (const s of shadows)
    s.scale.setScalar(
      stage === 'rise' ? 1.08 : (muffin ? 0.68 : 1) * loaf.scale.x,
    )
  // With the pot out, bread bakes in it; a muffin goes straight on the tray.
  potted = usePot && stage === 'bake' && !muffin
  lifted = false
  lifting = undefined
  dutch.group.visible = potted
  if (potted) {
    let high = 0
    for (let i = 1; i < clay.rest.length; i += 3) high = Math.max(high, clay.rest[i])
    const wide = seat(clay.rest).wide * 1.14,
      size = potSize(wide, high * 1.14)
    potR = size.r
    potFit = size.fit
    potHigh = high
    loaf.scale.setScalar(1.07 * potFit)
    loaf.position.y = potFloor * potR
    dough.material.uniforms.sunk.value = (potDeep * potR) / (1.14 * potFit)
    // Darkest where the dough meets the floor, gone by the wall.
    const r = potInside * potR * 1.08,
      shade = inPot.material.uniforms
    shade.core.value = Math.min(0.9, (wide * potFit) / r)
    shade.power.value = 1.3
    inPot.scale.set(r, r, 1)
    inPot.position.set(0.05 * r, potFloor * potR + 0.004, 0.04 * r)
    for (const s of shadows) s.visible = false
  }
  else dough.material.uniforms.sunk.value = 0
  dough.material.uniforms.shade.value = 1
  setLid(0)
  dish.visible = stage === 'photo'
  for (const s of served) s.visible = dish.visible
  dough.material.uniforms.under.value = -9
  // The plate's picture has its own shadow on the table.
  for (const s of shadows) s.visible = stage !== 'photo' && stage !== 'proof' && !potted
  if (stage === 'photo') {
    // The bake is seated in the plate's well, so its rounded underside
    // doesn't read as a gap; what would be below the plate is not drawn.
    const size = loaf.scale.x,
      sit = seat(clay.rest)
    const r = plateSize(clay.rest, size, undefined, sit.sink)
    dish.scale.set(r, 1, r)
    underDish.scale.set(r * 1.012, r * 1.012, 1)
    underDish.position.set(0.008 * r, 0.0012, 0.012 * r)
    dishCast.scale.set(r * 1.025, r * 1.025, 1)
    dishCast.position.set(0.06 * r, 0.001, 0.051 * r)
    loaf.position.y = well - sit.sink * size
    dough.material.uniforms.under.value = sit.sink
    // Freeze the filling once. Whole again and new cuts reuse these same particles.
    bakedFilling = full && snapshots.fill
      ? interior(folder.strip, snapshots.fill.fill, clay.rest, sit.sink, batch?.finish(clay.rest, sit.sink) ?? [])
      : []
    const foot = sit.foot * size,
      wide = sit.wide * size
    footR = foot
    wideR = wide
    // A bake that overhangs its foot, like a muffin's cap, shades the
    // plate beneath it and its own stem; a loaf, which hardly does, is
    // left as it is. That shade is deepest where the bake touches the
    // plate and thins out quickly away from it.
    const overhang = Math.min(0.5, Math.max(0, (sit.wide - sit.foot) / sit.wide - 0.08)),
      capped = Math.min(1, overhang * 3.6)
    dough.material.uniforms.overhang.value = overhang
    touch.material.uniforms.strength.value = 0.45 + 1.2 * overhang
    const pool = onDish.material.uniforms
    pool.strength.value = 0.14 + 1.5 * overhang
    pool.core.value = 0.5 + (sit.foot / (sit.wide * 1.12) - 0.5) * capped
    pool.power.value = 1 + 2 * capped
    // Under a cap the cast shadow shows too; it thins out from the foot
    // the same way instead of lying flat and dark.
    const far = cast.material.uniforms
    far.core.value = 0.74 + ((0.9 * sit.foot) / sit.wide - 0.74) * capped
    far.power.value = 1 + 1.2 * capped
    touch.scale.set(foot * 1.025, foot * 1.025, 1)
    touch.position.set(0.008 * foot, well + 0.003, 0.012 * foot)
    onDish.scale.set(wide * 1.12, wide * 1.12, 1)
    onDish.position.set(0.1 * wide, well + 0.002, 0.085 * wide)
    cast.scale.set(wide * 1.02, wide * 1.02, 1)
    cast.position.set(0.12 * wide, well + 0.001, 0.102 * wide)
  }
  if (stage === 'rise') {
    for (let i = 0; i < 24; i++) clay.smooth(0.49)
    batch = full && snapshots.fill?.fill.pieces.length
      ? fermentation(folder.strip, snapshots.fill.fill, dough.unit)
      : undefined
    riseFit = fitInBowl(clay.rest, riseFrom, riseTo)
    rise(0)
  }
  if (stage === 'proof') {
    batch?.shape(clay.rest)
    proofing(0)
  }
  loafShadows()
  if (stage === 'score') {
    clay.powder.splice(0, 3, ...powders[powder].colour)
    setMode(mode)
  }
  if (stage === 'stretch') {
    setTool('hands')
  } else roll?.putAway(true)
  if (stage === 'fill') {
    setScoop(arrived ? 'spread' : scoop)
  }
  view()
  update(started, 0)
  stash()
  if (stage === 'photo' && arrived) {
    // Once the close-up has gone, say where the bake was put.
    const saved = keep()
    spin = 2 * Math.PI
    frontView(false, async () => {
      if ((await saved) && stage === 'photo')
        toast('Saved to My Bakery', 6500, { label: 'View', run: openShelf })
    })
  }
}
/** Keeps the bake in the making in this browser, so that a reloaded page,
 *  or a tab a phone put away, can pick it up: the dough as each hands-on
 *  step so far was left, and as it is now. Called on every change of step
 *  and when the page is hidden. A finished bake is in My Bakery, and
 *  untouched dough is nothing to come back to. */
function stash(whole = true) {
  clearTimeout(stashSoon)
  stashSoon = 0
  if (!stashing || resuming) return
  if (stage === 'photo' || (stage === 'knead' && !touched)) return void forget()
  const left: Partial<Record<Step, Snapshot>> = {}
  if (whole) for (const s of steps.slice(0, at)) if (snapshots[s]) left[s] = snapshots[s]
  store({
    v: 1,
    when: Date.now(),
    quick: !full,
    muffin,
    recipe: { ...recipe },
    step: stage,
    left,
    live: timed(stage) ? undefined : snapshot(),
    home: (dough.home.array as Float32Array).slice(),
  } satisfies Progress<Snapshot>, whole)
}
// Leaving the page may not give the browser time to keep anything, so the
// dough is also kept a moment after each stroke.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stash(false)
})
addEventListener('pagehide', () => stash(false))
addEventListener('pointerup', () => {
  if (touched && !timed(stage) && stage !== 'photo') stashSoon ||= setTimeout(stash, 1500, false)
})
/** Picks up a bake that was kept: plays it through again from the dough
 *  each step was left with, as going on from step to step does, so that
 *  everything a step works out on arriving is worked out again. */
function resume(p: Progress<Snapshot>) {
  resuming = true
  try {
    if (p.quick === full) useBake(p.quick)
    selectDough(p.recipe.flavour)
    startOver(p.muffin)
    const to = steps.indexOf(p.step)
    // The sheet's surface is fixed while it is stretched, and the steps
    // after it take it from there.
    const surface = () => {
      if (stage !== 'stretch' || p.home?.length !== dough.home.array.length) return
      dough.home.array.set(p.home)
      dough.home.needsUpdate = true
    }
    for (let i = 0; i < to; i++) {
      const was = p.left[steps[i]]
      if (was) restore(was)
      // A wait that was over.
      else if (stage === 'rise') rise(1)
      else if (stage === 'proof') proofing(1)
      surface()
      go(i + 1)
    }
    if (p.live) restore(p.live)
    surface()
    recipe = { ...p.recipe }
    touched = true
    el('hint').hidden = true
    view()
  } finally {
    resuming = false
  }
}
/** On opening the game: offers the bake that was left, if there is one. */
async function pickUp() {
  const p = await stored<Snapshot>()
  if (!usable(p, clay.rest.length) || !p) {
    stashing = true
    return
  }
  let taken = false
  modal(
    'Continue your bake?',
    `<p>${reminder(p)}</p>`,
    'Continue',
    () => {
      taken = true
      try {
        resume(p)
      } catch {
        startOver(false)
        toast("That bake couldn't be picked up, so here is fresh dough.", 5000)
      }
    },
    'Start fresh',
  )
  // Enter takes the bake up again, rather than closing the question.
  button('ok').focus()
  el('modal').addEventListener(
    'close',
    () => {
      stashing = true
      if (!taken) forget()
      else stash()
    },
    { once: true },
  )
}
function startOver(m = muffin) {
  spread = 'jam'
  delete snapshots.fill
  batch = undefined
  bakedFilling = []
  kept = undefined
  touched = false
  at = 0
  stage = steps[0]
  reset(m)
  go(0)
}
/** From Finish, a new bake. The finished one stays in My Bakery, but slices
 *  cut, topped and plated on the counter would go without a word. */
function bakeAgain() {
  if (!halved) return startOver()
  modal(
    'Bake again?',
    '<p>This bake and its photo stay in My Bakery. The slices on your counter are cleared.</p>',
    'Bake again',
    () => startOver(),
    'Keep this one',
  )
}
function confirmReset(m = muffin) {
  if (stage === 'knead' && !touched) return startOver(m)
  modal(
    'Start fresh?',
    '<p>This will replace the dough on your counter.</p>',
    'Start over',
    () => startOver(m),
    'Keep baking',
  )
}
/** Makes the full bake or Quick bake the one being played. */
function useBake(quick: boolean) {
  full = !quick
  try {
    localStorage.setItem('dough-days-bake', quick ? 'quick' : 'full')
  } catch {
    // Private windows may refuse; the choice then lasts for this visit.
  }
  steps = flow(!full)
  drawSteps(steps)
  recipe.quick = !full
}
/** Changes between the full bake and Quick bake. Only at the Knead step,
 *  where nothing made so far depends on which it is: the dough on the
 *  counter stays, unless it is a muffin, which only Quick bake makes. */
function setBake(quick: boolean) {
  if (stage !== 'knead' || quick === !full) return
  const change = () => {
    useBake(quick)
    if (full && muffin) startOver(false)
    else {
      view()
      dirty = true
    }
  }
  if (full || !muffin || !touched) return change()
  modal(
    'Start fresh?',
    '<p>The full bake makes a loaf. This will replace the muffin on your counter.</p>',
    'Start over',
    change,
    'Keep baking',
  )
}
button('Full').onclick = () => setBake(false)
button('Quick').onclick = () => setBake(true)
button('Bread').onclick = () => {
  if (muffin) confirmReset(false)
}
button('Muffin').onclick = () => {
  if (!muffin) confirmReset(true)
}
button('Sprinkle').onclick = () => setScoop('sprinkle')
button('Roll').onclick = () => setTool('pin')
button('Hands').onclick = () => setTool('hands')
for (const kind of ['round', 'oval'] as Loaf[])
  button(kind === 'round' ? 'Round' : 'Oval').onclick = () => {
    if (stage !== 'shape' || shaper.now.kind === kind) return
    remember(snapshot())
    shaper.make(kind)
  }
button('Spread').onclick = () => setScoop('spread')
for (const [name, tool] of [['Press', 'press'], ['Pull', 'pull'], ['Smooth', 'smooth']] as const)
  button(name).onclick = () => {
    touchTool = tool
    view()
  }
button('Dust').onclick = () => setMode('dust')
button('Glaze').onclick = () => setMode('glaze')
button('Score').onclick = () => setMode('cut')
button('next').onclick = () => {
  if (waiting) return
  if (canSkip(stage, progress, potted && !lifted)) {
    // Run the same final frame as the clock. This also finishes the filling
    // simulation before the next stage reads it. Lid lifting stays manual.
    // Skipping ends the wait, not the step: the risen or baked dough is
    // there to look at, and the button now leads on.
    advanceTimer(performance.now(), true)
    return
  }
  if (potted && !lifted) liftLid()
  else if (at === steps.length - 1) bakeAgain()
  else go(at + 1)
}
button('back').onclick = () => {
  if (canGoBack(steps, at)) go(at - 1)
}
for (const f of Object.keys(flavours) as Flavour[])
  button('f-' + f).onclick = () => selectDough(f)
button('toggle').onclick = () => {
  el('controls').classList.toggle('closed')
  guidance(stage, camState === 'on', g2)
}
button('undo').onclick = undo
button('reset').onclick = () => stage === 'photo' ? bakeAgain() : confirmReset()
button('help').onclick = () =>
  modal(
    'How to play',
    `
<p><b>Start</b> · Open the flavour at the top to choose a full loaf or a quick bake. ${
      fingers
        ? 'Drag to knead. Choose Pull or Smooth at the top to change what a drag does. Twist with two fingers to turn.'
        : 'Drag to knead, hold Alt / Option to pull or Shift to smooth. Right-drag to turn.'
    }</p>
<p><b>Follow the recipe</b> · The bottom bar shows your next move. Tap the step name for the full list. Use Skip during Rise, Proof or Bake to finish the wait.</p>
<p><b>Decorate</b> · Pick a powder or glaze and drag to apply it. Use Score to make up to five cuts that open in the oven.</p>
<p><b>Serve</b> · Select Cut it and drag across the loaf. Choose Add toppings, tap a slice, then drag to add toppings. Plate up, then open the slice list to add or remove pieces. Drag to place, use the arrows${fingers ? '' : ' or Shift-drag'} to turn. Choose Share for a clean photo.</p>
<p><b>More controls</b> · Open the menu for gestures at each step, camera controls on desktop and saved bakes in My Bakery.</p>`,
    'Got it',
    () => {},
  )
/** The kitchen and the bake as one picture, without the buttons. */
function snap() {
  const out = document.createElement('canvas')
  out.width = canvas.width
  out.height = canvas.height
  const ctx = out.getContext('2d')!,
    w = out.width,
    h = out.height
  // Never a see-through picture: as a JPEG it would come out black.
  ctx.fillStyle = '#c99a63'
  ctx.fillRect(0, 0, w, h)
  const k = Math.max(w / room.width, h / room.height)
  const rw = k * room.width, rh = k * room.height
  const left = (w - rw) * roomPosition()
  ctx.drawImage(room, left, (h - rh) / 2, rw, rh)
  if (!weather.layer.hidden) ctx.drawImage(weather.layer, left, (h - rh) / 2, rw, rh)
  const visible = cursors.map((c) => c.visible)
  cursors.forEach((c) => (c.visible = false))
  draw()
  ctx.drawImage(canvas, 0, 0)
  ctx.drawImage(fx.sheet, 0, 0, w, h)
  cursors.forEach((c, i) => (c.visible = visible[i]))
  dirty = true
  return out
}
// Every finished bake goes into My Bakery by itself. `kept` is this bake's
// entry, so saving a photo after turning the loaf updates it rather than
// adding a second one.
let kept: Bake | undefined
const jpeg = (c: HTMLCanvasElement) =>
  new Promise<Blob>((done, fail) =>
    c.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/jpeg', 0.9),
  )
/** Keeps the bake's picture; answers whether this put a new bake on the shelf. */
async function keep(): Promise<boolean> {
  // The picture waits for the kitchen painting, or the bake would be kept
  // on an empty, black background.
  await ready
  if (stage !== 'photo') return false
  const shot = snap(),
    crop = thumbCrop(shot.width, shot.height),
    small = document.createElement('canvas')
  small.width = 480
  small.height = 360
  small.getContext('2d')!.drawImage(shot, crop.x, crop.y, crop.w, crop.h, 0, 0, 480, 360)
  try {
    const photo = await jpeg(shot),
      thumb = await jpeg(small)
    if (kept) {
      await put(Object.assign(kept, { photo, thumb }))
      return false
    }
    // A second Country Loaf is "Country Loaf 2", so the wall tells them apart.
    const name = freshName(recipeName(recipe), (await all()).map((b) => b.name))
    const bake = { at: Date.now(), name, recipe: { ...recipe }, photo, thumb }
    const id = await add(bake)
    if (id === undefined) {
      toast('My Bakery is full. Delete a bake there to keep new ones.', 6000)
      return false
    }
    kept = { ...bake, id }
    return true
  } catch {
    toast("This browser wouldn't keep the bake in My Bakery.", 5000)
    return false
  }
}
let openedAt = 0,
  waiting = false
const openShelf = shelf({
  again(r, close) {
    const start = () => {
      close()
      selectDough(r.flavour)
      // The same kind of bake as the one kept; a muffin is a Quick bake.
      const quick = r.quick !== false || r.shape === 'muffin'
      if (quick === full) useBake(quick)
      startOver(r.shape === 'muffin')
    }
    // A finished bake is already kept; dough still being made would be lost.
    if (stage === 'photo' || (stage === 'knead' && !touched)) return start()
    modal(
      'Start fresh?',
      '<p>This will replace the dough on your counter.</p>',
      'Start over',
      start,
      'Keep baking',
    )
  },
  // Rise and bake wait while the window is open.
  open: pause,
})
button('shelf').onclick = openShelf
button('sharePlate').onclick = button('shareBake').onclick = async () => {
  await ready
  if (stage !== 'photo' || !settled) return
  sharePhoto(snap(), kept?.name || recipeName(recipe))
}
button('save').onclick = () => {
  const out = snap()
  keep()
  download(out)
}
button('front').onclick = () => frontView(true)
button('garnish').onclick = () => { plateMode = 'Garnish'; view() }
button('eat').onclick = () => { plateMode = 'Eat'; view() }
button('finishDone').onclick = endPlateTool
button('finishUndo').onclick = () => {
  if (plateMode === 'Eat') {
    biteHistory.pop()?.()
    displayPlate()
  } else {
    garnish.undo()
    displayPlate()
    keep()
  }
  view()
}
for (const key of Object.keys(accents) as Accent[]) {
  button('accent-'+key).onclick = () => { accent = key; view() }
}
button('cleanSlice').onclick = clearSlice
button('turnLeft').onclick = () => rotatePlated(1)
button('turnRight').onclick = () => rotatePlated(-1)
for (const style of ['staggered', 'fan', 'neat'] as const) {
  button(style).onclick = () => {
    if (!servingPlate || !plated) return
    layoutStyle = style
    stylePlate(servingPlate, style, plateRadius)
    displayPlate()
    keep()
  }
}
button('slices').onclick = () => laid ? togglePlate() : layOut()
button('cut').onclick = () => {
  if (halved) mend()
  else {
    knife = !knife
    view()
  }
}
function update(t: number, dt: number) {
  fx.draw(t, dt, stage)
  // Served, the bake makes one slow turn on its card.
  if (spin > 0 && card.isOpen()) {
    const by = Math.min(spin, dt * 1.35)
    spin -= by
    loaf.rotation.y += by
    dirty = true
  }
  if (halved && !settled) {
    const k = T.MathUtils.clamp((t - movedAt) / moveFor, 0, 1)
    if (laid && !plated) serveFrame(k)
    else if (!laid) {
      const e = k * k * (3 - 2 * k)
      pieces.forEach((piece, i) => {
        parts[i].position.lerpVectors(piece.from, piece.to, e)
      })
    }
    // The paired face occludes light while the neighbouring slice is close.
    for (const cut of cuts) {
      const a = cut.front.mesh, b = cut.back.mesh
      // The face has a fixed local matrix. Propagate the new parent poses
      // before reading it, including when reduced motion skips every frame.
      a.updateWorldMatrix(true, false, true)
      b.updateWorldMatrix(true, false, true)
      const centre = new T.Vector3(cut.cx-cut.from, cut.cy-low(), 0)
      const distance = centre.clone().applyMatrix4(a.matrixWorld).distanceTo(centre.applyMatrix4(b.matrixWorld))
      const shade = !plated && a.parent?.visible && b.parent?.visible ? .38 * Math.exp(-2.5 * distance) : 0
      a.material.uniforms.shade.value = b.material.uniforms.shade.value = shade
    }
    if (plated) lighting.update(2 * plateRadius, 2 * plateRadius, 0, pieces, parts, true)
    else lighting.update(2 * plank.scale.x, 2 * plank.scale.z, plank.position.z, pieces, parts)
    dirty = true
    if (k === 1) {
      settled = true
      if (fifth) layOut()
      else {
        view()
        if (laid) keep()
      }
    }
  }
  // Keep a fully risen dough centred in the bowl if it gets turned.
  if (stage === 'rise' && progress === 1) rise(1)
  if (timed(stage) && progress < 1 && !waiting) advanceTimer(t)
}

function advanceTimer(t: number, skip = false) {
  dirty = true
  const ease = (k: number) => k * k * (3 - 2 * k),
    part = (from: number, ms: number) => skip ? 1 : Math.min(1, Math.max(0, (t - from) / ms))
  // In the pot the bake has two halves, with the lid lifted between.
  const before = progress
  const covered = potted ? part(started, 8000) : 0,
    open = potted && lifted ? part(liftedAt + 700, 8000) : 0
  progress = potted
    ? 0.5 * covered + 0.5 * open
    : part(started, stage === 'bake' ? 8500 : 6500)
  const p = ease(progress)
  if (potted && lifted && lidOff < 1) setLid(Math.max(lidOff, part(liftedAt, 1100)))
  if (stage === 'rise') {
    const lift = Math.min(1, Math.max(0, (p - 0.5) * 2))
    fabric.visible = lift < 1
    fabric.position.set(2 * lift, 2.8 * lift, -3 * lift)
    fabric.rotation.z = 0.48 * lift
    fabric.scale.y = 1 + 0.3 * p
    rise(p)
    if (fabric.visible) cover()
  } else if (stage === 'proof') {
    proofing(p)
  } else if (potted) {
    // Under the lid the dough springs up and its cuts open, but it
    // stays pale; it only browns once the lid is off.
    const up = ease(covered)
    loaf.scale.setScalar((1.07 + 0.07 * up) * potFit)
    dough.material.uniforms.sprung.value = up
    dough.material.uniforms.bake.value = 0.17 * up + 0.83 * ease(open)
    dough.material.uniforms.fire.value =
      0.81 + 0.11 * Math.sin(t * 0.011) + 0.06 * Math.sin(t * 0.007)
  } else {
    loaf.scale.setScalar(1.07 + 0.07 * p)
    dough.material.uniforms.bake.value = dough.material.uniforms.sprung.value = p
    dough.material.uniforms.fire.value =
      0.81 + 0.11 * Math.sin(t * 0.011) + 0.06 * Math.sin(t * 0.007)
  }
  el('progress').querySelector('span')!.textContent =
    progress < 1
      ? stage === 'rise'
        ? 'Letting it rise…'
        : stage === 'proof'
          ? 'Proofing in its basket…'
          : !potted
          ? 'Baking…'
          : lifted
            ? 'Lid off · 15 min'
            : covered < 1
              ? 'Lid on · 25 min'
              : 'Lift the lid!'
      : stage === 'rise'
        ? steps[at + 1] === 'shape'
          ? 'Risen! Ready to shape'
          : 'Ready to dust and score!'
        : stage === 'proof'
          ? 'Proofed! Ready to dust and score'
          : 'Golden and ready!'
  el('progress').querySelector('i')!.style.width = progress * 100 + '%'
  if (potted && covered === 1 && !lifted && before < 0.5) {
    view()
    toast('Drag the lid up, or press Lift the lid.')
    fx.ding()
  }
  if (progress === 1) {
    view()
    if (stage === 'bake') fx.ding()
  }
}
drawSteps(steps)
selectDough(recipe.flavour)
startOver(false)
pickUp()
let lastDust = 0
canvas.addEventListener('pointermove', (e) => {
  const stroke = clay.strokes.get(e.pointerId)
  if (
    !stroke ||
    e.timeStamp - lastDust < 65 ||
    stroke.tool === 'rotate' ||
    stroke.tool === 'glaze'
  )
    return
  fx.dust(
    e.clientX / innerWidth,
    e.clientY / innerHeight,
    stroke.tool === 'dust' ? powders[powder].swatch : undefined,
  )
  lastDust = e.timeStamp
})
window.addEventListener('keydown', (e) => {
  if (
    (e.metaKey || e.ctrlKey) &&
    e.key.toLowerCase() === 'z' &&
    !picker.open() && !document.querySelector('dialog[open]')
  ) {
    e.preventDefault()
    undo()
  }
})
const narrow = matchMedia('(max-width: 830px), (max-height: 540px)')
// Use one crop across all months, including the phone view.
function roomPosition() {
  return portraitRoom.matches && stage !== 'bake' ? 0.32 : 0.5
}
function updateKitchen() {
  const url = backdrop()
  room.style.objectPosition = weather.layer.style.objectPosition = roomPosition() * 100 + '% 50%'
  button('kitchen').disabled = stage === 'bake'
  if (requested === url) {
    if (displayed === url) weather.show(url, picker.sky())
    return
  }
  requested = url
  const photo = url === 'oven' ? oven : new Image()
  if (photo !== oven) photo.src = './' + url + (url === 'december' ? '.png' : '.webp')
  ready = Promise.all([photo.decode(), url === 'oven' ? undefined : corner]).then(([, edge]) => {
    if (url !== requested) return
    frameKitchen(room, photo, edge, url)
    displayed = url
    weather.show(url, picker.sky())
    dirty = true
  }).catch(() => {
    if (url !== requested) return
    requested = ''
    toast('Kitchen unavailable. Try selecting the month again.')
  })
  dirty = true
}
function compact() {
  updateKitchen()
  if ((innerWidth <= 680 || innerHeight <= 540) && camState !== 'off')
    webcam.stop()

  el('controls').classList.add('closed')
  el('phone').hidden = innerWidth > 680 && innerHeight > 540
  guidance(stage, camState === 'on', g2)
}
compact()
narrow.addEventListener('change', compact)
portraitRoom.addEventListener('change', compact)
