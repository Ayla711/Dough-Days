import * as T from 'three'
import type { buildLoaf } from './loaf'
import { grid, heightAt, type Survey } from './sheet'
import {
  sprinkles,
  spreads,
  spoon,
  land,
  mayAdd,
  fence,
  onSheet,
  noFilling,
  copyFilling,
  type Filling,
  type Piece,
  type Sprinkle,
  type Spread,
} from './fill'

// The Fill step on screen: sprinkles are cut-out photos standing on the
// sheet, each with the shadow it threw when it was photographed; the paste
// is painted into a picture of the table seen from above, which the dough's
// shader lays over the sheet. fill.ts has the data and rules.

/** What the hand is doing: letting sprinkles fall, or spreading paste. */
export type Scoop = { sprinkle: Sprinkle } | { spread: Spread }

const kinds = Object.keys(sprinkles) as Sprinkle[]
/** Every kind's picture has cells this many pixels square: pieces in the
 *  top row, their shadows in the bottom one. */
const cell = 192,
  most = 11
/** The paste picture: this many pixels to one dough unit. */
const fine = 100
/** How far up a sprinkle is let go, and how long it takes to come down. */
const drop = 1.5

/** A piece on its way down: how far along it is, 0 to 1. */
type Fall = { t: number; sway: number }
/** Where a point of the flat sheet is now (x, y, z), and how much of a
 *  piece lying there shows, 0 to 1. */
export type Carried = (x: number, y: number, z: number) => [number, number, number, number]

export function filling(
  dough: ReturnType<typeof buildLoaf>,
  scene: T.Scene,
  camera: T.Camera,
  /** The sheet as it lies, looked at from above. */
  seen: () => Survey,
) {
  const u = dough.material.uniforms
  let now: Filling = noFilling(),
    on = false,
    // The sheet seen from above: looked at afresh whenever a filling is set.
    lay: Survey = { high: new Float32Array(0), cover: 0, tall: 0, sheer: 0, holes: 0 }

  // --- Paste -------------------------------------------------------------
  const paper = document.createElement('canvas')
  paper.width = Math.round(grid.x * 2 * fine)
  paper.height = Math.round(grid.z * 2 * fine)
  const ink = paper.getContext('2d')!
  const smear = new T.CanvasTexture(paper)
  smear.generateMipmaps = false
  smear.minFilter = smear.magFilter = T.LinearFilter
  // The picture's top row is the far side of the table.
  smear.flipY = false
  u.smear.value = smear
  const across = Math.round((grid.x * 2) / grid.cell),
    deep = Math.round((grid.z * 2) / grid.cell)
  const fenceMap = new T.DataTexture(new Uint8Array(across * deep), across, deep, T.RedFormat)
  fenceMap.needsUpdate = true
  fenceMap.minFilter = fenceMap.magFilter = T.LinearFilter
  u.fenceMap.value = fenceMap
  const photos: Partial<Record<Spread, T.Texture>> = {},
    loader = new T.TextureLoader()
  let changed = true
  function photo(kind: Spread) {
    return (photos[kind] ??= loader.load(`./fill/${kind}.webp`, (t) => {
      t.wrapS = t.wrapT = T.MirroredRepeatWrapping
      t.colorSpace = T.NoColorSpace
      t.needsUpdate = changed = true
    }))
  }
  /** One touch of the spoon on the table at (x, z). */
  function dab(x: number, z: number) {
    const px = (x + grid.x) * fine,
      pz = (z + grid.z) * fine,
      r = spoon * fine
    const soft = ink.createRadialGradient(px, pz, r * 0.2, px, pz, r)
    soft.addColorStop(0, 'rgba(255,255,255,.5)')
    soft.addColorStop(0.7, 'rgba(255,255,255,.28)')
    soft.addColorStop(1, 'rgba(255,255,255,0)')
    ink.fillStyle = soft
    ink.fillRect(px - r, pz - r, r * 2, r * 2)
    smear.needsUpdate = changed = true
  }
  function paint() {
    ink.globalCompositeOperation = 'source-over'
    ink.fillStyle = '#000'
    ink.fillRect(0, 0, paper.width, paper.height)
    ink.globalCompositeOperation = 'lighter'
    for (const s of now.strokes) for (let i = 0; i < s.length; i += 2) dab(s[i], s[i + 1])
    smear.needsUpdate = changed = true
  }
  function pasteLook() {
    const k = now.spread
    if (k) u.smearArt.value = photo(k)
    const look = k ? spreads[k] : undefined
    u.smearLook.value.set(on && look && now.strokes.length ? 1 : 0, look?.gloss ?? 0, look?.clear ?? 0, look?.edge ?? 0)
    u.smearTone.value.set(look?.fine ?? 1, look?.glow ?? 0)
    changed = true
  }

  // --- Sprinkles -----------------------------------------------------------
  // All the kinds' pictures side by side in one, so every piece is drawn in
  // one go, far ones first.
  const album = document.createElement('canvas')
  album.width = cell * most
  album.height = cell * 2 * kinds.length
  const page = album.getContext('2d')!
  const pictures = new T.CanvasTexture(album)
  pictures.premultiplyAlpha = true
  pictures.colorSpace = T.NoColorSpace
  kinds.forEach((k, row) => {
    const img = new Image()
    img.onload = () => {
      page.drawImage(img, 0, row * cell * 2)
      pictures.needsUpdate = changed = true
    }
    img.src = `./fill/${k}.webp`
  })
  // How wide a cell lies on the table, so a kind's usual piece is `wide`.
  const span = {} as Record<Sprinkle, number>
  for (const k of kinds) {
    const widths = sprinkles[k].cuts.map((c) => c[2]).sort((a, b) => a - b)
    span[k] = sprinkles[k].wide / widths[widths.length >> 1]
  }
  const room = 400
  const geo = new T.BufferGeometry(),
    xyz = new Float32Array(room * 2 * 4 * 3),
    uv = new Float32Array(room * 2 * 4 * 2),
    // x: how much of it shows, y: 1 for a shadow.
    how = new Float32Array(room * 2 * 4 * 2),
    order = new Uint16Array(room * 2 * 6)
  for (let q = 0; q < room * 2; q++) order.set([0, 1, 2, 2, 1, 3].map((i) => q * 4 + i), q * 6)
  geo.setAttribute('position', new T.BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geo.setAttribute('how', new T.BufferAttribute(how, 2))
  geo.setIndex(new T.BufferAttribute(order, 1))
  const pieces = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { map: { value: pictures } },
      transparent: true,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `
        attribute vec2 how;
        varying vec2 at,is;
        void main(){at=uv;is=how;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `
        uniform sampler2D map;
        varying vec2 at,is;
        void main(){
          vec4 t=texture2D(map,at);
          // A shadow darkens and warms what it falls on; a piece is its own
          // photo, in the kitchen's warm light.
          float shade=min(1.,t.a*1.15)*is.x;
          gl_FragColor=is.y>.5?vec4(vec3(.3,.16,.07)*shade*.8,shade*.8):vec4(t.rgb*vec3(1.03,1.,.93),t.a)*is.x;
        }`,
    }),
  )
  pieces.frustumCulled = false
  pieces.renderOrder = 4
  pieces.visible = false
  scene.add(pieces)
  const falls = new Map<Piece, Fall>()
  let carried: Carried | undefined
  const right = new T.Vector3(),
    up = new T.Vector3()
  /** Writes one square of a picture, standing to face the camera at `p`. */
  function quad(q: number, p: Piece, shadow: boolean, lift: number, shift: number, show: number, spin: number) {
    const kind = sprinkles[p.kind],
      c = kind.cuts[p.cut],
      size = span[p.kind] * p.size,
      row = kinds.indexOf(p.kind) * 2 + (shadow ? 1 : 0)
    // Where the piece touches the dough, in its cell: flat ones about their
    // middle, ones that stand up nearer their foot.
    const ax = c[0],
      ay = c[1] + (c[4] - c[1]) * (kind.light ? 0.25 : 0.45)
    // Folded, a piece goes where its place on the sheet has gone.
    const to = carried?.(p.x, heightAt(lay, p.x, p.z), p.z),
      px = to ? to[0] : p.x,
      pz = to ? to[2] : p.z,
      y = (to ? to[1] : heightAt(lay, p.x, p.z)) + lift
    if (to) show *= to[3]
    const cos = Math.cos(p.turn + spin),
      sin = Math.sin(p.turn + spin)
    for (let k = 0; k < 4; k++) {
      const cx = k & 1,
        cy = k >> 1
      // Offsets from the touching point, x right and y up, then turned.
      const ox = (cx - ax) * size,
        oy = (ay - cy) * size,
        rx = ox * cos - oy * sin + shift,
        ry = ox * sin + oy * cos
      const i = (q * 4 + k) * 3
      xyz[i] = px + right.x * rx + up.x * ry
      xyz[i + 1] = y + right.y * rx + up.y * ry
      xyz[i + 2] = pz + right.z * rx + up.z * ry
      const j = (q * 4 + k) * 2
      uv[j] = ((p.cut + cx) * cell) / album.width
      uv[j + 1] = 1 - ((row + cy) * cell) / album.height
      how[j] = show
      how[j + 1] = shadow ? 1 : 0
    }
  }
  /** Lays every piece out again: shadows under everything, then the pieces,
   *  far ones first so near ones overlap them. */
  function arrange() {
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    up.setFromMatrixColumn(camera.matrixWorld, 1)
    const list = [...now.pieces].sort((a, b) => a.z - b.z),
      n = Math.min(room, list.length)
    for (let i = 0; i < n; i++) {
      const p = list[i],
        f = falls.get(p),
        light = sprinkles[p.kind].light
      // Heavy things drop faster and faster; a petal slows as it nears and
      // rocks from side to side on the way.
      const t = f ? f.t : 1,
        left = f ? (light ? (1 - t) ** 1.6 : 1 - t * t) : 0,
        rock = f && light ? Math.sin(t * 9 + f.sway) * 0.16 * left : 0
      quad(i, p, true, 0, 0, (1 - left) ** 2, 0)
      quad(n + i, p, false, left * drop, rock, Math.min(1, t * 6), rock * 1.6)
    }
    geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = geo.attributes.how.needsUpdate = true
    geo.setDrawRange(0, n * 2 * 6)
    changed = true
  }

  // --- The hand ------------------------------------------------------------
  type Hold = { tool: Scoop; x: number; z: number; due: number; stroke?: number[] }
  const holds = new Map<number, Hold>()
  const ray = new T.Raycaster(),
    level = new T.Plane(new T.Vector3(0, 1, 0)),
    hit = new T.Vector3()
  /** The table point under a screen point (0 to 1 across and down), at the
   *  height of the sheet's top. */
  function under(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), camera)
    level.constant = -lay.tall * 0.8
    return ray.ray.intersectPlane(level, hit)
  }
  function sprinkle(h: Hold, kind: Sprinkle) {
    if (!mayAdd(now, kind)) return false
    // A few tries: a spot may be taken or off the dough.
    for (let tries = 0; tries < 4; tries++) {
      const p = land(now, lay, kind, h.x, h.z)
      if (!p) continue
      now.pieces.push(p)
      falls.set(p, { t: 0, sway: Math.random() * 6.3 })
      arrange()
      return true
    }
    return false
  }
  function spreadTo(h: Hold, x: number, z: number) {
    // Dabs close enough together to run into one stroke.
    const gap = spoon * 0.3,
      far = Math.hypot(x - h.x, z - h.z),
      steps = Math.max(1, Math.ceil(far / gap))
    for (let i = 1; i <= steps; i++) {
      const qx = h.x + ((x - h.x) * i) / steps,
        qz = h.z + ((z - h.z) * i) / steps
      if (!onSheet(lay, qx, qz)) continue
      h.stroke!.push(qx, qz)
      dab(qx, qz)
    }
    h.x = x
    h.z = z
  }
  /** Starts a stroke. Says whether anything can come of it. */
  function begin(id: number, x: number, y: number, tool: Scoop) {
    const p = under(x, y)
    if (!p || !onSheet(lay, p.x, p.z)) return false
    if ('sprinkle' in tool && !mayAdd(now, tool.sprinkle)) return false
    const h: Hold = { tool, x: p.x, z: p.z, due: 0.1 }
    holds.set(id, h)
    if ('spread' in tool) {
      now.spread = tool.spread
      now.strokes.push((h.stroke = [p.x, p.z]))
      dab(p.x, p.z)
      pasteLook()
    } else sprinkle(h, tool.sprinkle)
    return true
  }
  function move(id: number, x: number, y: number) {
    const h = holds.get(id),
      p = h && under(x, y)
    if (!h || !p) return
    if ('spread' in h.tool) spreadTo(h, p.x, p.z)
    else {
      h.x = p.x
      h.z = p.z
    }
  }
  function end(id: number) {
    holds.delete(id)
  }
  /** Once a frame. Says whether the picture changed. */
  function frame(dt: number) {
    if (!on) return false
    for (const h of holds.values())
      if ('sprinkle' in h.tool) {
        h.due -= dt
        if (h.due <= 0) {
          sprinkle(h, h.tool.sprinkle)
          h.due = sprinkles[h.tool.sprinkle].light ? 0.16 : 0.12
        }
      }
    if (falls.size) {
      for (const [p, f] of falls) {
        f.t += dt / (sprinkles[p.kind].light ? 0.95 : 0.3)
        if (f.t >= 1) falls.delete(p)
      }
      arrange()
    }
    const was = changed
    changed = false
    return was
  }
  paint()
  /** Puts a filling on the sheet as it was left: for Undo and Back. */
  function set(f: Filling) {
    now = copyFilling(f)
    holds.clear()
    falls.clear()
    lay = seen()
    const { inside } = fence(lay),
      bytes = fenceMap.image.data as Uint8Array
    for (let i = 0; i < inside.length; i++) bytes[i] = Math.round(inside[i] * 255)
    fenceMap.needsUpdate = true
    paint()
    pasteLook()
    arrange()
  }
  /** Turns the step on or off. `margin` shows the edge paste keeps clear.
   *  `follow` is given while the sheet is being folded: it says where a
   *  point of the flat sheet has gone and how much of a piece there shows. */
  function show(is: boolean, margin = false, follow?: Carried) {
    on = is
    carried = is ? follow : undefined
    holds.clear()
    pieces.visible = is
    u.fenceShow.value = is && margin ? 1 : 0
    pasteLook()
  }
  return {
    begin,
    move,
    end,
    frame,
    set,
    show,
    /** Lays the pieces out again after the sheet under them has moved. */
    arrange,
    holds,
    /** The filling as it is now; `copy` for one that won't change. */
    get now() {
      return now
    },
    copy: () => copyFilling(now),
  }
}
