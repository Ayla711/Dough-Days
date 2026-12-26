import { handleEnd } from './worktop.ts'
import * as T from 'three'
import { pin as barrel } from './sheet'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Props are real models lit to sit in the painted kitchen. The numbers below
// were fitted against the painting itself: the rolling pin's light and dark
// sides, and the short warm shadow under the butter dish.

/** Model metres to scene units: the dough is 3.24 units and 28 cm wide. */
export const metre = 3.24 / 0.28
/** The pin is drawn as thick as the painted one it replaces. */
const pinScale = 1.41
/** Towards the window: behind the table and a little to the left. */
export const sun = new T.Vector3(-0.4, 1, -0.8).normalize()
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
export function bakeShadow(renderer: T.WebGLRenderer, model: T.Object3D, halfX: number, halfZ: number) {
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
 *  over the painting, so the warm tint is mixed in rather than multiplied.
 *  `lift` is how far the prop is held above the table: its shadow slides
 *  away from the window, spreads and pales. */
export function shadowPatch(map: T.Texture, halfX: number, halfZ: number) {
  const patch = new T.Mesh(
    new T.PlaneGeometry(halfX * 2, halfZ * 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { map: { value: map }, lift: { value: 0 }, axis: { value: new T.Vector2(1, 0) } },
      vertexShader:
        'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D map; uniform float lift; uniform vec2 axis; varying vec2 at; void main(){
        vec2 light = vec2(0.4,0.8);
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

/** The scene of props, drawn over the dough's scene with the same camera.
 *  The rolling pin lies along the table's width; `lay` puts the middle of it
 *  over the table point (x, z), its underside `base` above the table, turned
 *  about its own axis by `spin`. `shade` is its shadow seen from above (see
 *  `shadeHalf`), for the dough to wear. */
export async function props(renderer: T.WebGLRenderer) {
  const scene = new T.Scene()
  const window = new T.DirectionalLight(0xffe8cc, 2.7)
  window.position.copy(sun)
  scene.add(window, new T.HemisphereLight(0xffe2bd, 0xf0a048, 1.7))
  // Props mirror the kitchen they stand in rather than a grey studio.
  const room = await new T.TextureLoader().loadAsync('./kitchen.webp')
  room.colorSpace = T.SRGBColorSpace
  room.mapping = T.EquirectangularReflectionMapping
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromEquirectangular(room).texture
  scene.environmentIntensity = 0.5
  room.dispose()
  pmrem.dispose()

  const wood = (await new GLTFLoader().loadAsync('./props/rolling-pin.glb')).scene
  const scale = metre * pinScale
  wood.scale.set(
    (scale * barrel.half) / 2.03,
    (scale * barrel.radius) / 0.522,
    (scale * barrel.radius) / 0.522,
  )
  wood.traverse((o) => {
    // Lift the beech towards the paler, yellower wood of the painted pin.
    if (o instanceof T.Mesh) o.material.color.setRGB(1.2, 1.9, 3.6)
  })
  wood.updateMatrixWorld(true)
  // Keep the full working barrel. Shorten just the overhanging grips,
  // before baking their shadow, in the same units as the contact solver.
  const half = new T.Box3().setFromObject(wood).max.x
  wood.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const pos = o.geometry.attributes.position,
      v = new T.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
      if (Math.abs(v.x) <= barrel.half) continue
      v.x = Math.sign(v.x) * T.MathUtils.mapLinear(Math.abs(v.x), barrel.half, half, barrel.half, handleEnd)
      o.worldToLocal(v)
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    o.geometry.computeVertexNormals()
    o.geometry.computeBoundingBox()
    o.geometry.computeBoundingSphere()
  })
  const shade = bakeShadow(renderer, wood, shadeHalf.x, shadeHalf.z),
    patch = shadowPatch(shade, shadeHalf.x, shadeHalf.z)
  // The model stands on its underside; it turns about the middle of its
  // thickness.
  const radius = new T.Box3().setFromObject(wood).max.y / 2,
    axle = new T.Group()
  wood.position.y = -radius
  axle.add(wood)
  const pin = new T.Group()
  pin.add(axle, patch)
  scene.add(pin)
  function lay(x: number, z: number, base: number, spin: number, angle = 0) {
    pin.rotation.y = -angle
    patch.material.uniforms.axis.value.set(Math.cos(angle), Math.sin(angle))
    pin.position.set(x, 0, z)
    axle.position.y = base + radius
    axle.rotation.x = spin
    patch.material.uniforms.lift.value = Math.max(0, base)
  }
  lay(0, 0, 0, 0)
  return { scene, pin, lay, shade }
}
