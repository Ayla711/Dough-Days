import * as T from 'three'
import { floor, type buildLoaf } from './loaf'
import type { sculpt } from './sculpt'
import { ground } from './ground'
import {
  board,
  sheer,
  torn,
  slab,
  enough,
  press,
  tug,
  mend,
  survey,
  underside,
  heightAt,
  nearEdge,
  lipAt,
  type Survey,
} from './sheet'

// The Stretch step: the kneaded dough is pressed flat with the palm, then
// its edges are pulled out until it is a thin sheet that fills the outline
// on the table. sheet.ts has the maths; this puts it on screen and under the
// pointer or the hand.

/** What a drag does: it is decided by where the drag starts. */
export type Move = 'press' | 'pull' | 'mend'
type Hold = {
  move: Move
  /** The spot being worked, in the dough's own space. */
  x: number
  z: number
  /** Where the pointer was on the table, at the height of the held spot. */
  at: T.Vector3
  height: number
  /** The middle of the dough when the drag began. */
  mx: number
  mz: number
  /** How far this pull has gone. */
  gone: number
}
/** How far one pull can take the dough. */
const reach = 0.9
/** How the sheet is coming along, for the words on screen. */
export type Report = {
  /** How far to a full sheet, 0 to 1. */
  done: number
  flat: boolean
  sheer: boolean
  holes: boolean
}

/** The dashed outline of the sheet to aim for, lying on the table. */
function outline() {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(board.x * 2 + 0.4, board.z * 2 + 0.4),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { fade: { value: 1 } },
      vertexShader:
        'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float fade; varying vec2 p; void main(){
        vec2 size=vec2(${board.x},${board.z}); float r=${board.corner};
        vec2 q=abs(p)-(size-r);
        float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;
        // How far round the outline this point is, for the dashes.
        float t=q.x>0.&&q.y>0.?size.y-r+r*atan(q.y,q.x):q.x>0.?abs(p.y):size.y-r+r*1.5708+(size.x-r-abs(p.x));
        float dash=smoothstep(.5,.56,abs(fract(t/.3)-.5)*2.);
        float line=1.-smoothstep(.006,.022,abs(d));
        gl_FragColor=vec4(1.,.97,.9,.38*fade*line*(1.-dash));}`,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.002
  mesh.renderOrder = -3
  mesh.visible = false
  return mesh
}

export function stretching(
  dough: ReturnType<typeof buildLoaf>,
  clay: ReturnType<typeof sculpt>,
  camera: T.Camera,
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  /** The round shadows the ball of dough has in the other steps. */
  blobs: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[],
  tell: (r: Report) => void,
) {
  const { loaf, material } = dough,
    index = dough.geo.index!.array,
    xyz = clay.rest
  const shade = ground(renderer, scene, loaf)
  const guide = outline()
  scene.add(guide)
  const full = blobs.map((b) => b.material.uniforms.strength.value as number)
  const holds = new Map<number, Hold>()
  const lip = dough.lip.array as Float32Array
  for (let j = 0; j < lip.length; j++) lip[j] = lipAt(dough.unit[j * 3 + 1])
  dough.lip.needsUpdate = true
  let on = false,
    base = underside(xyz),
    seen = survey(xyz, index),
    stale = true,
    looked = 0,
    rebake = true,
    plain = false,
    turned = 0,
    grown = 1
  const ray = new T.Raycaster(),
    level = new T.Plane(new T.Vector3(0, 1, 0)),
    v = new T.Vector3()

  function look() {
    if (stale) {
      seen = survey(xyz, index, loaf.rotation.y)
      stale = false
      looked = performance.now()
      const flat = seen.tall < slab + 0.1
      // The ball's own round shadows give way to the sheet's as it flattens.
      const w = Math.min(1, Math.max(0, (1.45 - seen.tall) / 0.6)),
        mix = w * w * (3 - 2 * w)
      shade.strength = mix
      blobs.forEach((b, i) => (b.material.uniforms.strength.value = full[i] * (1 - mix)))
      material.uniforms.band.value = Math.min(0.58, Math.max(0.05, seen.tall * 0.36))
      guide.material.uniforms.fade.value = 1 - T.MathUtils.smoothstep(seen.cover, 0.55, enough)
      // Pressing alone covers some of the board; what counts is the rest.
      // A thick slab rolled out to the outline is not a sheet yet.
      tell({
        done: Math.min(flat ? 1 : 0.95, seen.cover / enough),
        flat,
        sheer: seen.sheer > 20,
        holes: seen.holes > 0,
      })
    }
    return seen
  }
  function changed() {
    clay.wake()
    stale = true
  }
  /** Has any of the dough left the floured part of the table? */
  function strays() {
    const cos = Math.cos(loaf.rotation.y),
      sin = Math.sin(loaf.rotation.y)
    for (let i = 0; i < xyz.length; i += 3) {
      const x = (xyz[i] * cos + xyz[i + 2] * sin) / 3.15,
        z = (-xyz[i] * sin + xyz[i + 2] * cos) / 2.6
      if (x * x + z * z > 1) return true
    }
    return false
  }
  /** The pointer's place on the table, at a height above it. */
  function onTable(x: number, y: number, height: number) {
    ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera)
    level.constant = -height
    return ray.ray.intersectPlane(level, new T.Vector3())
  }
  /** Starts a drag at the screen point (x, y), both 0 to 1. `want` forces
   *  what it does; otherwise where it starts decides. */
  function begin(id: number, x: number, y: number, want?: Move | 'grab') {
    const hit = clay.cast(x, y)
    if (!hit) return undefined
    const s = look(),
      p = loaf.worldToLocal(hit.point.clone()),
      high = heightAt(s, hit.point.x, hit.point.z)
    const thin =
      high > 0 && high - floor < sheer * 0.9 && !nearEdge(s, hit.point.x, hit.point.z, 0.22)
    // Until it is pressed flat, any touch presses. After that a drag from
    // the edge pulls the dough out and one in the middle presses it
    // thinner; a pinching hand always takes hold.
    const flat = s.tall < slab + 0.1
    const move: Move =
      want === 'grab'
        ? thin
          ? 'mend'
          : flat
            ? 'pull'
            : 'press'
        : (want ??
          (thin
            ? 'mend'
            : flat && nearEdge(s, hit.point.x, hit.point.z, 0.5)
              ? 'pull'
              : 'press'))
    // The middle of the dough, to tell which way is outward.
    let mx = 0,
      mz = 0
    for (let i = 0; i < xyz.length; i += 3) {
      mx += (xyz[i] * 3) / xyz.length
      mz += (xyz[i + 2] * 3) / xyz.length
    }
    const height = move === 'pull' ? Math.max(floor, hit.point.y) : 0
    holds.set(id, {
      move,
      x: p.x,
      z: p.z,
      at: onTable(x, y, height) ?? hit.point.clone(),
      height,
      mx,
      mz,
      gone: 0,
    })
    work(id, x, y, true)
    return move
  }
  function work(id: number, x: number, y: number, start = false) {
    const h = holds.get(id)
    if (!h) return
    if (h.move === 'pull') {
      const to = onTable(x, y, h.height)
      if (!to || start) return
      v.subVectors(to, h.at).clampLength(0, 0.3)
      h.at.add(v)
      v.applyAxisAngle(T.Object3D.DEFAULT_UP, -loaf.rotation.y)
      // Dough is pulled out, never shoved back in on itself: that would
      // only crumple it.
      const ox = h.x - h.mx,
        oz = h.z - h.mz,
        far = Math.hypot(ox, oz)
      if (far > 0.3) {
        const inward = Math.min(0, (v.x * ox + v.z * oz) / far)
        v.x -= (inward * ox) / far
        v.z -= (inward * oz) / far
      }
      // Dough only stretches so far in one pull before it slips from the
      // fingers.
      v.clampLength(0, Math.max(0, reach - h.gone))
      if (v.lengthSq() < 1e-8) return
      const before = xyz.slice(),
        [nx, nz] = tug(xyz, h.x, h.z, v.x, v.z)
      // The dough stays on the floured part of the table.
      if (strays()) return xyz.set(before)
      h.gone += v.length()
      h.x = nx
      h.z = nz
      return changed()
    }
    const hit = clay.cast(x, y)
    if (!hit) return
    const p = loaf.worldToLocal(hit.point.clone()),
      far = Math.hypot(p.x - h.x, p.z - h.z)
    h.x = p.x
    h.z = p.z
    if (h.move === 'mend') {
      if (mend(xyz, base, p.x, p.z)) changed()
      return
    }
    if (press(xyz, p.x, p.z, start ? 0.05 : Math.min(0.07, 0.012 + far * 0.2), lip) > 0) changed()
  }
  function end(id: number) {
    const h = holds.get(id)
    if (!h) return
    holds.delete(id)
    stale = true
    if (h.move === 'mend') {
      // The pinched dough settles into the sheet round it.
      for (let i = 0; i < 4; i++) clay.smooth(0.5, v.set(h.x, floor + sheer, h.z), 0.9)
      return
    }
    // Dough has no sharp corners: its edge rounds off as it is worked. A
    // tear doesn't close by itself, though.
    const holes: number[] = []
    for (let j = 0; j < base.length; j++)
      if (!base[j] && xyz[j * 3 + 1] - floor < torn * 1.3) holes.push(j * 3 + 1, xyz[j * 3 + 1])
    for (let i = 0; i < 3; i++) clay.smooth(0.5)
    for (let i = 0; i < holes.length; i += 2) xyz[holes[i]] = holes[i + 1]
  }
  /** Once a frame while this step is on. `moved` says the shown dough
   *  changed shape, `busy` that something other than a hand here is still
   *  working it. A palm held still keeps sinking in. */
  function frame(dt: number, moved: boolean, busy = false) {
    if (!on && !plain) return
    if (on) {
      for (const h of holds.values())
        if (h.move === 'press' && press(xyz, h.x, h.z, dt * 0.45, lip) > 0) changed()
      if (stale && ((!holds.size && !busy) || performance.now() - looked > 120)) look()
      // Until it is flat the dough's surface is still taking shape; from
      // then on its flour and marbling belong to the sheet and stretch
      // with it.
      if (seen.tall >= slab + 0.1 && (moved || rebake)) {
        dough.home.array.set(dough.pos.array)
        dough.home.needsUpdate = true
      }
    }
    // A loaf's shadow turns and grows with it.
    const { rotation, scale } = dough.loaf
    if (plain && (rotation.y !== turned || scale.x !== grown)) rebake = true
    if (moved || rebake) {
      turned = rotation.y
      grown = scale.x
      shade.bake()
      rebake = false
    }
  }
  /** Turns the step on or off: the outline, the sheet's own shadow and its
   *  thin places only show while the dough is a sheet. `fresh` when the
   *  step is being entered, rather than a stroke undone. `working` is false
   *  in a later step that shows the sheet as it was left, without the
   *  outline to aim for. */
  function show(is: boolean, fresh = false, working = true) {
    holds.clear()
    on = is
    plain = false
    if (is && fresh) {
      dough.home.array.set(xyz)
      dough.home.needsUpdate = true
    }
    shade.patch.visible = is
    guide.visible = is && working
    material.uniforms.wear.value.set(is ? torn : 0, is ? sheer : 0)
    if (is) {
      // The rim is thin by nature, so it is never taken for a thin spot.
      base = underside(xyz)
      for (let j = 0; j < base.length; j++) if (lip[j] < 0.6) base[j] = 1
      stale = rebake = true
      look()
    } else {
      material.uniforms.band.value = 0.58
      blobs.forEach((b, i) => (b.material.uniforms.strength.value = full[i]))
    }
  }
  /** For dough that is neither the kneaded ball nor the flat sheet, as
   *  when it is folded, rolled or shaped into a loaf: its shadow is the one
   *  worked out from its shape. Call after `show`, which ends it. */
  function own() {
    plain = true
    shade.patch.visible = true
    shade.strength = 1
    blobs.forEach((b) => (b.material.uniforms.strength.value = 0))
    rebake = true
  }
  return { begin, move: work, end, frame, show, look, own, holds, changed }
}
