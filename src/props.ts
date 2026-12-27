import * as T from 'three'
import type { kitchen } from './kitchen'
import { slide, sun as sunAt } from './room.ts'

// The rolling pin is the kitchen scene's own (see kitchen.ts): it lies where
// the scene puts it until it is picked up, and is then drawn by the scene's
// code over the dough, wherever the hand has it. What is worked out here is
// only its shadow on the table and on the dough while it is in hand, from
// the pin's own shape and the scene's sun.

/** Towards the window: behind the table and to the right. */
const sun = new T.Vector3(...sunAt)
/** Lit table colour, and how much of it a full contact shadow leaves. */
const table = [0.894, 0.58, 0.306],
  contact = [0.58, 0.45, 0.24]

/** Where shadow sample `i` of `n` comes from: half from a wide patch of
 *  window, half from the room overhead, so the shadow is darkest where the
 *  prop meets the table and fades within a few centimetres. */
function sampleLight(i: number, n: number, out: T.Vector3) {
  const r = Math.sqrt((i + 0.5) / n),
    a = i * 2.39996
  if (i % 2) return out.set(Math.cos(a) * 0.8 * r, 1, Math.sin(a) * 0.8 * r)
  const side = out.crossVectors(sun, T.Object3D.DEFAULT_UP).normalize(),
    up = new T.Vector3().crossVectors(sun, side)
  return out
    .multiplyScalar(0.35 * r * Math.cos(a))
    .addScaledVector(up, 0.35 * r * Math.sin(a))
    .add(sun)
}

/** How much of the light each point of the table around `model` loses, as a
 *  texture seen from straight above: x to the right, far side of the table up. */
function bakeShadow(renderer: T.WebGLRenderer, model: T.Object3D, halfX: number, halfZ: number) {
  const w = 768,
    h = Math.round((w * halfZ) / halfX),
    n = 51 // 255 / 51 is a whole step, so the sum reaches full strength
  // The blurred copies are for the shadow of a prop held above the table.
  const one = new T.WebGLRenderTarget(w, h, { depthBuffer: false }),
    sum = new T.WebGLRenderTarget(w, h, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
  const above = new T.OrthographicCamera(-halfX, halfX, halfZ, -halfZ, 0, 50)
  above.up.set(0, 0, -1)
  above.position.set(0, 20, 0)
  above.lookAt(0, 0, 0)
  const flat = new T.Scene(),
    cast = model.clone(true),
    white = new T.MeshBasicMaterial({ side: T.DoubleSide, depthTest: false })
  cast.traverse((o) => {
    if (o instanceof T.Mesh) o.material = white
  })
  const squash = new T.Group()
  squash.matrixAutoUpdate = false
  squash.add(cast)
  flat.add(squash)
  const add = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  add.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.MeshBasicMaterial({
        map: one.texture,
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: 1 / n,
        depthTest: false,
      }),
    ),
  )
  const from = new T.Vector3(),
    was = renderer.getRenderTarget(),
    clear = renderer.getClearColor(new T.Color()),
    alpha = renderer.getClearAlpha(),
    auto = renderer.autoClear
  renderer.setClearColor(0, 1)
  renderer.setRenderTarget(sum)
  renderer.clear()
  for (let i = 0; i < n; i++) {
    sampleLight(i, n, from)
    // Slide every point along the light until it lands on the table.
    squash.matrix.set(1, -from.x / from.y, 0, 0, 0, 0, 0, 0, 0, -from.z / from.y, 1, 0, 0, 0, 0, 1)
    renderer.autoClear = true
    renderer.setRenderTarget(one)
    renderer.render(flat, above)
    renderer.autoClear = false
    renderer.setRenderTarget(sum)
    renderer.render(add, lens)
  }
  renderer.setRenderTarget(was)
  renderer.setClearColor(clear, alpha)
  renderer.autoClear = auto
  one.dispose()
  return sum.texture
}

/** Half the width and depth of the patch of table the pin's shadow is worked
 *  out for, with the pin in its middle. */
export const shadeHalf = { x: 4.8, z: 2.4 }

/** A patch on the table that darkens it by a baked shadow. The canvas lies
 *  over the kitchen's picture, so the warm tint is mixed in rather than
 *  multiplied.
 *  `lift` is how far the prop is held above the table: its shadow slides
 *  away from the window, spreads and pales. */
function shadowPatch(map: T.Texture, halfX: number, halfZ: number) {
  const patch = new T.Mesh(
    new T.PlaneGeometry(halfX * 2, halfZ * 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { map: { value: map }, lift: { value: 0 }, axis: { value: new T.Vector2(1, 0) } },
      vertexShader:
        'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D map; uniform float lift; uniform vec2 axis; varying vec2 at; void main(){
        vec2 light = vec2(${slide.join(',')});
        vec2 offset = vec2(dot(light,axis),dot(light,vec2(-axis.y,axis.x)));
        vec2 from = at - lift * offset / vec2(9.6,-4.8);
        vec2 rim = smoothstep(0., .06, from) * smoothstep(0., .06, 1. - from);
        float lost = texture2D(map, from, log2(1. + 9. * lift)).r * 1.2 * rim.x * rim.y / (1. + 1.5 * lift);
        vec3 left = pow(vec3(${contact.join(',')}), vec3(lost));
        float a = 1. - left.b;
        gl_FragColor = vec4(vec3(${table.join(',')}) * (left - left.b) / max(a, 1e-4), a);}`,
    }),
  )
  patch.rotation.x = -Math.PI / 2
  patch.position.y = 0.004
  patch.renderOrder = -1
  return patch
}

/** The rolling pin in hand. `home` is where the kitchen keeps it: the middle
 *  of it on the table, and the angle it lies at. `lay` puts the middle of it
 *  over the table point (x, z), its underside `base` above the table, turned
 *  about its own axis by `spin` and lying at `angle`; `rest` puts it back
 *  where the kitchen keeps it. `scene` holds its shadow on the table, drawn
 *  over the dough's scene with the same camera, and `shade` is that shadow
 *  seen from above (see `shadeHalf`), for the dough to wear. */
export async function props(renderer: T.WebGLRenderer, room: ReturnType<typeof kitchen>) {
  const scene = new T.Scene()
  const wood = await room.part('Pin')
  // Where it lies: its middle, and the way its length runs on the table.
  const box = new T.Box3().setFromObject(wood),
    mid = box.getCenter(new T.Vector3()),
    radius = (box.max.y - box.min.y) / 2
  let xx = 0,
    xz = 0,
    zz = 0
  const v = new T.Vector3()
  wood.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const pos = o.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).sub(mid)
      xx += v.x * v.x
      xz += v.x * v.z
      zz += v.z * v.z
    }
  })
  const lies = 0.5 * Math.atan2(2 * xz, xx - zz),
    home = { x: mid.x, z: mid.z, angle: lies }
  // The same pin lying along the table's width on its underside, for its
  // shadow; and the move that takes the scene's pin there.
  const flat = new T.Matrix4()
    .makeRotationY(lies)
    .multiply(new T.Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z))
  const along = new T.Group()
  wood.traverse((o) => {
    if (o instanceof T.Mesh) along.add(new T.Mesh(o.geometry.clone().applyMatrix4(flat)))
  })
  const shade = bakeShadow(renderer, along, shadeHalf.x, shadeHalf.z),
    patch = shadowPatch(shade, shadeHalf.x, shadeHalf.z)
  const pin = new T.Group()
  pin.add(patch)
  scene.add(pin)
  const to = new T.Matrix4(),
    turn = new T.Matrix4()
  function lay(x: number, z: number, base: number, spin: number, angle = 0) {
    pin.rotation.y = -angle
    pin.position.set(x, 0, z)
    patch.visible = true
    patch.material.uniforms.axis.value.set(Math.cos(angle), Math.sin(angle))
    patch.material.uniforms.lift.value = Math.max(0, base)
    // From lying flat along the width: turned about its axis, laid at the
    // angle, lifted and carried.
    to.makeTranslation(x, base + radius, z)
      .multiply(turn.makeRotationY(-angle))
      .multiply(turn.makeRotationX(spin))
      .multiply(turn.makeTranslation(0, -radius, 0))
      .multiply(flat)
    room.hold('Pin', to)
  }
  function rest() {
    patch.visible = false
    room.hold('Pin')
  }
  rest()
  return { scene, pin, lay, rest, shade, home }
}
